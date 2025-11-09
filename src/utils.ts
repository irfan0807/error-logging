import { ErrorPayload } from './types';

/**
 * Utility functions for error logging
 */

/**
 * Create a standardized error payload from an Error object
 */
export function createErrorPayload(
  error: Error | ErrorEvent | PromiseRejectionEvent | any,
  config: {
    appName: string;
    environment: string;
    release?: string;
    level?: 'error' | 'warning' | 'info';
  },
  context?: Record<string, any>
): ErrorPayload {
  const timestamp = new Date().toISOString();
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  let message = 'Unknown error';
  let stack: string | undefined;
  let type = 'Error';
  let lineNumber: number | undefined;
  let columnNumber: number | undefined;
  let filename: string | undefined;

  // Handle different error types
  if (error instanceof ErrorEvent) {
    message = error.message;
    stack = error.error?.stack;
    type = error.error?.name || 'ErrorEvent';
    lineNumber = error.lineno;
    columnNumber = error.colno;
    filename = error.filename;
  } else if (error instanceof Error) {
    message = error.message;
    stack = error.stack;
    type = error.name;
  } else if (error?.reason instanceof Error) {
    // Promise rejection with Error object
    message = error.reason.message;
    stack = error.reason.stack;
    type = error.reason.name || 'PromiseRejection';
  } else if (error?.reason) {
    // Promise rejection with non-Error value
    message = String(error.reason);
    type = 'PromiseRejection';
  } else if (typeof error === 'string') {
    message = error;
  } else if (error?.message) {
    message = error.message;
    stack = error.stack;
    type = error.name || 'Error';
  } else {
    message = JSON.stringify(error);
  }

  return {
    message,
    stack,
    type,
    timestamp,
    appName: config.appName,
    environment: config.environment,
    release: config.release,
    url,
    userAgent,
    lineNumber,
    columnNumber,
    filename,
    context,
    level: config.level || 'error',
  };
}

/**
 * Safely stringify an object, handling circular references
 */
export function safeStringify(obj: any): string {
  const seen = new WeakSet();
  return JSON.stringify(obj, (_key, value) => {
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular]';
      }
      seen.add(value);
    }
    return value;
  });
}

/**
 * Log debug messages if debug mode is enabled
 */
export function debugLog(debug: boolean, ...args: any[]): void {
  if (debug && typeof console !== 'undefined' && console.log) {
    console.log('[ErrorLogger]', ...args);
  }
}

/**
 * Generate a unique ID for error batches
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Check if we're in a browser environment
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.document !== 'undefined';
}
