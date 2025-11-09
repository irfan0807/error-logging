/**
 * Configuration options for initializing the error logger
 */
export interface ErrorLoggerConfig {
  /**
   * Backend endpoint URL to send error logs
   * @example "https://api.tetrabillboard.com/log-error"
   */
  endpoint?: string;

  /**
   * Application name for identifying the source
   * @example "cart-app"
   */
  appName: string;

  /**
   * Environment where the app is running
   * @example "production", "staging", "development"
   */
  environment: string;

  /**
   * Release version of the application
   * @example "v1.2.3"
   */
  release?: string;

  /**
   * Enable batching mode to send errors in groups
   * @default false
   */
  batch?: boolean;

  /**
   * Batch size for grouping errors (only used when batch is true)
   * @default 10
   */
  batchSize?: number;

  /**
   * Batch interval in milliseconds (only used when batch is true)
   * @default 5000
   */
  batchInterval?: number;

  /**
   * Enable debug mode for verbose logging
   * @default false
   */
  debug?: boolean;

  /**
   * AWS S3 configuration for direct uploads
   */
  s3?: S3Config;

  /**
   * Custom headers to include in HTTP requests
   */
  headers?: Record<string, string>;

  /**
   * Maximum number of retry attempts for failed uploads
   * @default 3
   */
  maxRetries?: number;

  /**
   * Enable automatic error capture on initialization
   * @default true
   */
  autoCaptureErrors?: boolean;

  /**
   * Custom error filter function
   * Return false to ignore specific errors
   */
  beforeSend?: (payload: ErrorPayload) => boolean | ErrorPayload;
}

/**
 * AWS S3 configuration options
 */
export interface S3Config {
  /**
   * S3 bucket name
   */
  bucket?: string;

  /**
   * S3 region
   * @example "us-east-1"
   */
  region?: string;

  /**
   * AWS access key ID
   */
  accessKeyId?: string;

  /**
   * AWS secret access key
   */
  secretAccessKey?: string;

  /**
   * Pre-signed URL for direct S3 upload (alternative to credentials)
   */
  presignedUrl?: string;

  /**
   * Custom S3 key prefix
   * @default "error-logs/"
   */
  keyPrefix?: string;
}

/**
 * Error payload structure sent to backend or S3
 */
export interface ErrorPayload {
  /**
   * Error message
   */
  message: string;

  /**
   * Error stack trace
   */
  stack?: string;

  /**
   * Error type/name
   */
  type: string;

  /**
   * Timestamp when error occurred (ISO 8601)
   */
  timestamp: string;

  /**
   * Application name
   */
  appName: string;

  /**
   * Environment
   */
  environment: string;

  /**
   * Release version
   */
  release?: string;

  /**
   * URL where error occurred
   */
  url: string;

  /**
   * User agent string
   */
  userAgent: string;

  /**
   * Line number where error occurred
   */
  lineNumber?: number;

  /**
   * Column number where error occurred
   */
  columnNumber?: number;

  /**
   * Filename where error occurred
   */
  filename?: string;

  /**
   * Additional context data
   */
  context?: Record<string, any>;

  /**
   * Error severity level
   */
  level: 'error' | 'warning' | 'info';
}

/**
 * Internal error queue item
 */
export interface QueuedError {
  payload: ErrorPayload;
  retryCount: number;
  timestamp: number;
}
