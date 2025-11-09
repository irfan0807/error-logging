import { ErrorPayload } from './types';
import { debugLog, safeStringify } from './utils';

/**
 * HTTP Transport for sending errors to a backend endpoint
 */
export class HttpTransport {
  private endpoint: string;
  private headers: Record<string, string>;
  private debug: boolean;
  private maxRetries: number;

  constructor(
    endpoint: string,
    headers: Record<string, string> = {},
    debug: boolean = false,
    maxRetries: number = 3
  ) {
    this.endpoint = endpoint;
    this.headers = {
      'Content-Type': 'application/json',
      ...headers,
    };
    this.debug = debug;
    this.maxRetries = maxRetries;
  }

  /**
   * Send a single error payload to the backend
   */
  async send(payload: ErrorPayload): Promise<boolean> {
    return this.sendWithRetry(payload, 0);
  }

  /**
   * Send multiple error payloads in a batch
   */
  async sendBatch(payloads: ErrorPayload[]): Promise<boolean> {
    if (payloads.length === 0) {
      return true;
    }

    debugLog(this.debug, `Sending batch of ${payloads.length} errors to ${this.endpoint}`);

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: this.headers,
        body: safeStringify({ errors: payloads }),
      });

      if (response.ok) {
        debugLog(this.debug, 'Batch sent successfully');
        return true;
      } else {
        debugLog(this.debug, `Failed to send batch: ${response.status} ${response.statusText}`);
        return false;
      }
    } catch (error) {
      debugLog(this.debug, 'Error sending batch:', error);
      return false;
    }
  }

  /**
   * Send with retry logic
   */
  private async sendWithRetry(payload: ErrorPayload, retryCount: number): Promise<boolean> {
    debugLog(this.debug, `Sending error to ${this.endpoint}`, payload);

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: this.headers,
        body: safeStringify(payload),
      });

      if (response.ok) {
        debugLog(this.debug, 'Error sent successfully');
        return true;
      } else {
        debugLog(this.debug, `Failed to send error: ${response.status} ${response.statusText}`);
        
        if (retryCount < this.maxRetries && this.shouldRetry(response.status)) {
          return this.retryWithBackoff(payload, retryCount);
        }
        return false;
      }
    } catch (error) {
      debugLog(this.debug, 'Error sending to backend:', error);
      
      if (retryCount < this.maxRetries) {
        return this.retryWithBackoff(payload, retryCount);
      }
      return false;
    }
  }

  /**
   * Retry with exponential backoff
   */
  private async retryWithBackoff(payload: ErrorPayload, retryCount: number): Promise<boolean> {
    const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
    debugLog(this.debug, `Retrying in ${delay}ms (attempt ${retryCount + 1}/${this.maxRetries})`);
    
    await new Promise(resolve => setTimeout(resolve, delay));
    return this.sendWithRetry(payload, retryCount + 1);
  }

  /**
   * Determine if we should retry based on status code
   */
  private shouldRetry(status: number): boolean {
    // Retry on 5xx errors and 429 (rate limit)
    return status >= 500 || status === 429;
  }
}
