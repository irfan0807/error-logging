import { ErrorLoggerConfig, ErrorPayload, QueuedError } from './types';
import { HttpTransport } from './transport';
import { S3Transport } from './s3-transport';
import { createErrorPayload, debugLog, isBrowser } from './utils';

/**
 * Main ErrorLogger class
 */
export class ErrorLogger {
  private config: Required<Omit<ErrorLoggerConfig, 's3' | 'release' | 'headers' | 'beforeSend' | 'endpoint'>> & {
    s3?: ErrorLoggerConfig['s3'];
    release?: string;
    headers?: Record<string, string>;
    beforeSend?: ErrorLoggerConfig['beforeSend'];
    endpoint?: string;
  };
  
  private httpTransport?: HttpTransport;
  private s3Transport?: S3Transport;
  private errorQueue: QueuedError[] = [];
  private batchTimer?: number;
  private isInitialized: boolean = false;
  private originalConsoleError?: typeof console.error;
  private originalWindowOnError?: OnErrorEventHandler;
  private originalUnhandledRejection?: ((event: PromiseRejectionEvent) => void) | null;

  constructor(config: ErrorLoggerConfig) {
    // Set defaults
    this.config = {
      endpoint: config.endpoint || undefined,
      appName: config.appName,
      environment: config.environment,
      release: config.release,
      batch: config.batch ?? false,
      batchSize: config.batchSize ?? 10,
      batchInterval: config.batchInterval ?? 5000,
      debug: config.debug ?? false,
      s3: config.s3,
      headers: config.headers,
      maxRetries: config.maxRetries ?? 3,
      autoCaptureErrors: config.autoCaptureErrors ?? true,
      beforeSend: config.beforeSend,
    };

    // Initialize transports
    if (this.config.endpoint) {
      this.httpTransport = new HttpTransport(
        this.config.endpoint,
        this.config.headers,
        this.config.debug,
        this.config.maxRetries
      );
    }

    if (this.config.s3) {
      this.s3Transport = new S3Transport(
        this.config.s3,
        this.config.debug,
        this.config.maxRetries
      );
    }

    if (!this.httpTransport && !this.s3Transport) {
      console.warn('[ErrorLogger] No transport configured. Please provide either endpoint or s3 config.');
    }

    if (this.config.autoCaptureErrors && isBrowser()) {
      this.setupErrorHandlers();
      this.isInitialized = true;
    }

    debugLog(this.config.debug, 'ErrorLogger initialized', this.config);
  }

  /**
   * Setup global error handlers
   */
  private setupErrorHandlers(): void {
    if (!isBrowser()) {
      debugLog(this.config.debug, 'Not in browser environment, skipping error handler setup');
      return;
    }

    // Capture window.onerror
    this.originalWindowOnError = window.onerror;
    window.onerror = (message, source, lineno, colno, error) => {
      this.handleError(error || new Error(String(message)), {
        filename: source,
        lineNumber: lineno,
        columnNumber: colno,
      });

      // Call original handler if exists
      if (this.originalWindowOnError) {
        return this.originalWindowOnError(message, source, lineno, colno, error);
      }
      return false;
    };

    // Capture unhandled promise rejections
    this.originalUnhandledRejection = window.onunhandledrejection;
    window.onunhandledrejection = (event: PromiseRejectionEvent) => {
      this.handleError(event.reason, {
        type: 'UnhandledPromiseRejection',
      });

      // Call original handler if exists
      if (this.originalUnhandledRejection) {
        this.originalUnhandledRejection(event);
      }
    };

    // Intercept console.error
    this.originalConsoleError = console.error;
    console.error = (...args: any[]) => {
      // Create error from console.error arguments
      const errorMessage = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      this.handleError(new Error(errorMessage), {
        type: 'ConsoleError',
        level: 'error',
      });

      // Call original console.error
      if (this.originalConsoleError) {
        this.originalConsoleError.apply(console, args);
      }
    };

    debugLog(this.config.debug, 'Error handlers registered');
  }

  /**
   * Handle an error and send it to configured transports
   */
  private handleError(error: any, context?: Record<string, any>): void {
    try {
      let payload = createErrorPayload(
        error,
        {
          appName: this.config.appName,
          environment: this.config.environment,
          release: this.config.release,
          level: context?.level || 'error',
        },
        context
      );

      // Apply beforeSend filter
      if (this.config.beforeSend) {
        const result = this.config.beforeSend(payload);
        if (result === false) {
          debugLog(this.config.debug, 'Error filtered by beforeSend');
          return;
        } else if (typeof result === 'object') {
          payload = result;
        }
      }

      if (this.config.batch) {
        this.addToQueue(payload);
      } else {
        this.sendError(payload);
      }
    } catch (err) {
      debugLog(this.config.debug, 'Error handling error:', err);
    }
  }

  /**
   * Add error to batch queue
   */
  private addToQueue(payload: ErrorPayload): void {
    const queuedError: QueuedError = {
      payload,
      retryCount: 0,
      timestamp: Date.now(),
    };

    this.errorQueue.push(queuedError);
    debugLog(this.config.debug, `Added error to queue (${this.errorQueue.length}/${this.config.batchSize})`);

    // Flush if batch size reached
    if (this.errorQueue.length >= this.config.batchSize) {
      this.flush();
    } else {
      // Set timer for batch interval
      this.scheduleBatchFlush();
    }
  }

  /**
   * Schedule batch flush
   */
  private scheduleBatchFlush(): void {
    if (this.batchTimer) {
      return;
    }

    this.batchTimer = window.setTimeout(() => {
      this.flush();
      this.batchTimer = undefined;
    }, this.config.batchInterval);
  }

  /**
   * Send error immediately (non-batched)
   */
  private async sendError(payload: ErrorPayload): Promise<void> {
    const promises: Promise<boolean>[] = [];

    if (this.httpTransport) {
      promises.push(this.httpTransport.send(payload));
    }

    if (this.s3Transport) {
      promises.push(this.s3Transport.upload(payload));
    }

    await Promise.all(promises.map(p => p.catch(e => e)));
  }

  /**
   * Manually log an error
   */
  public logError(error: Error | string, context?: Record<string, any>): void {
    const errorObj = typeof error === 'string' ? new Error(error) : error;
    this.handleError(errorObj, context);
  }

  /**
   * Manually log a message
   */
  public logMessage(message: string, level: 'error' | 'warning' | 'info' = 'info', context?: Record<string, any>): void {
    this.handleError(new Error(message), { ...context, level });
  }

  /**
   * Flush the error queue
   */
  public async flush(): Promise<void> {
    if (this.errorQueue.length === 0) {
      return;
    }

    debugLog(this.config.debug, `Flushing ${this.errorQueue.length} errors`);

    const errors = this.errorQueue.map(qe => qe.payload);
    this.errorQueue = [];

    // Clear batch timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = undefined;
    }

    const promises: Promise<boolean>[] = [];

    if (this.httpTransport) {
      promises.push(this.httpTransport.sendBatch(errors));
    }

    if (this.s3Transport) {
      promises.push(this.s3Transport.uploadBatch(errors));
    }

    await Promise.all(promises.map(p => p.catch(e => e)));
  }

  /**
   * Remove error handlers and cleanup
   */
  public destroy(): void {
    if (!this.isInitialized) {
      return;
    }

    // Flush remaining errors
    this.flush();

    // Restore original handlers
    if (isBrowser()) {
      if (this.originalWindowOnError !== undefined) {
        window.onerror = this.originalWindowOnError;
      }

      if (this.originalUnhandledRejection !== undefined) {
        window.onunhandledrejection = this.originalUnhandledRejection;
      }

      if (this.originalConsoleError) {
        console.error = this.originalConsoleError;
      }
    }

    // Clear batch timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = undefined;
    }

    this.isInitialized = false;
    debugLog(this.config.debug, 'ErrorLogger destroyed');
  }
}
