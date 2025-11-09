import { ErrorLogger } from './error-logger';
import { ErrorLoggerConfig } from './types';

// Singleton instance
let loggerInstance: ErrorLogger | null = null;

/**
 * Initialize the error logger with configuration
 * @param config Configuration options
 * @returns ErrorLogger instance
 */
export function initErrorLogger(config: ErrorLoggerConfig): ErrorLogger {
  // Destroy existing instance if any
  if (loggerInstance) {
    loggerInstance.destroy();
  }

  loggerInstance = new ErrorLogger(config);
  return loggerInstance;
}

/**
 * Get the current logger instance
 * @returns Current ErrorLogger instance or null
 */
export function getErrorLogger(): ErrorLogger | null {
  return loggerInstance;
}

/**
 * Log an error manually
 * @param error Error object or message
 * @param context Additional context
 */
export function logError(error: Error | string, context?: Record<string, any>): void {
  if (!loggerInstance) {
    console.warn('[ErrorLogger] Logger not initialized. Call initErrorLogger() first.');
    return;
  }
  loggerInstance.logError(error, context);
}

/**
 * Log a message with a specific level
 * @param message Message to log
 * @param level Severity level
 * @param context Additional context
 */
export function logMessage(
  message: string,
  level: 'error' | 'warning' | 'info' = 'info',
  context?: Record<string, any>
): void {
  if (!loggerInstance) {
    console.warn('[ErrorLogger] Logger not initialized. Call initErrorLogger() first.');
    return;
  }
  loggerInstance.logMessage(message, level, context);
}

/**
 * Flush any pending errors
 */
export async function flush(): Promise<void> {
  if (loggerInstance) {
    await loggerInstance.flush();
  }
}

/**
 * Destroy the logger and cleanup
 */
export function destroyErrorLogger(): void {
  if (loggerInstance) {
    loggerInstance.destroy();
    loggerInstance = null;
  }
}

// Export types
export * from './types';
export { ErrorLogger } from './error-logger';
