/**
 * Advanced usage examples for @tetrabillboard/error-logger
 * 
 * NOTE: This file contains example code and is not meant to be compiled.
 * Copy the relevant examples into your own project.
 */

// @ts-nocheck

import { 
  initErrorLogger, 
  logError, 
  logMessage, 
  flush, 
  destroyErrorLogger,
  ErrorLoggerConfig 
} from '@tetrabillboard/error-logger';

// ========================================
// Example 1: Production Configuration
// ========================================

const productionConfig: ErrorLoggerConfig = {
  endpoint: 'https://api.tetrabillboard.com/log-error',
  appName: 'cart-app',
  environment: 'production',
  release: 'v1.2.3',
  batch: true,
  batchSize: 20,
  batchInterval: 10000,
  debug: false,
  maxRetries: 3,
  headers: {
    'Authorization': `Bearer ${process.env.API_TOKEN}`,
    'X-Client-Version': '1.2.3'
  },
  beforeSend: (payload) => {
    // Filter out known third-party errors
    const ignoredPatterns = [
      'Script error',
      'ResizeObserver loop',
      'chrome-extension://',
      'moz-extension://'
    ];
    
    if (ignoredPatterns.some(pattern => payload.message.includes(pattern))) {
      return false;
    }
    
    // Add user context
    payload.context = {
      ...payload.context,
      userId: getUserId(),
      sessionId: getSessionId(),
      userAgent: navigator.userAgent,
      screenResolution: `${screen.width}x${screen.height}`,
      timestamp: Date.now()
    };
    
    return payload;
  }
};

// ========================================
// Example 2: Development Configuration
// ========================================

const developmentConfig: ErrorLoggerConfig = {
  endpoint: 'http://localhost:3000/log-error',
  appName: 'cart-app',
  environment: 'development',
  batch: false,
  debug: true,
  beforeSend: (payload) => {
    // Log to console in development
    console.group('🔴 Error Captured');
    console.error('Message:', payload.message);
    console.error('Stack:', payload.stack);
    console.error('Context:', payload.context);
    console.groupEnd();
    return payload;
  }
};

// ========================================
// Example 3: Dual Transport (API + S3)
// ========================================

const dualTransportConfig: ErrorLoggerConfig = {
  endpoint: 'https://api.tetrabillboard.com/log-error',
  appName: 'cart-app',
  environment: 'production',
  s3: {
    presignedUrl: 'https://my-bucket.s3.amazonaws.com/errors/upload?signature=...'
  }
};

// ========================================
// Example 4: Error Context Enrichment
// ========================================

function enrichErrorContext() {
  const logger = initErrorLogger({
    endpoint: 'https://api.example.com/errors',
    appName: 'my-app',
    environment: 'production',
    beforeSend: (payload) => {
      // Add performance metrics
      if (window.performance) {
        const perfData = window.performance.timing;
        payload.context = {
          ...payload.context,
          performance: {
            loadTime: perfData.loadEventEnd - perfData.navigationStart,
            domReady: perfData.domContentLoadedEventEnd - perfData.navigationStart,
            responseTime: perfData.responseEnd - perfData.requestStart
          }
        };
      }
      
      // Add browser info
      payload.context = {
        ...payload.context,
        browser: {
          language: navigator.language,
          cookieEnabled: navigator.cookieEnabled,
          onLine: navigator.onLine,
          platform: navigator.platform
        }
      };
      
      // Add page visibility
      payload.context = {
        ...payload.context,
        pageVisible: !document.hidden
      };
      
      return payload;
    }
  });
  
  return logger;
}

// ========================================
// Example 5: React Error Boundary
// ========================================

import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log to error logger
    logError(error, {
      errorBoundary: true,
      componentStack: errorInfo.componentStack,
      component: errorInfo.componentStack?.split('\n')[1]?.trim()
    });
  }

  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>;
    }
    return this.props.children;
  }
}

// ========================================
// Example 6: Async Function Error Handling
// ========================================

async function fetchDataWithErrorHandling() {
  try {
    const response = await fetch('https://api.example.com/data');
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    // Log the error with context
    logError(error, {
      operation: 'fetchData',
      url: 'https://api.example.com/data',
      timestamp: Date.now()
    });
    
    // Re-throw or handle gracefully
    throw error;
  }
}

// ========================================
// Example 7: Form Submission Error Tracking
// ========================================

function handleFormSubmit(formData) {
  try {
    // Validate form
    if (!formData.email) {
      throw new Error('Email is required');
    }
    
    // Submit form
    submitForm(formData);
    
  } catch (error) {
    // Log validation errors
    logError(error, {
      formAction: 'submit',
      formData: {
        hasEmail: !!formData.email,
        hasName: !!formData.name,
        fieldCount: Object.keys(formData).length
      },
      userAction: 'form_submission'
    });
  }
}

// ========================================
// Example 8: API Client with Error Tracking
// ========================================

class APIClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      });

      if (!response.ok) {
        const error = new Error(`API Error: ${response.status}`);
        
        // Log API errors
        logError(error, {
          apiEndpoint: endpoint,
          statusCode: response.status,
          statusText: response.statusText,
          method: options.method || 'GET',
          url
        });
        
        throw error;
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        // Network error
        logError(error, {
          errorType: 'network',
          apiEndpoint: endpoint,
          offline: !navigator.onLine
        });
      }
      throw error;
    }
  }
}

// ========================================
// Example 9: Page Unload Handler
// ========================================

function setupPageUnloadHandler() {
  window.addEventListener('beforeunload', async (event) => {
    // Flush any pending errors before page unload
    await flush();
  });

  // For better support across browsers
  window.addEventListener('pagehide', async (event) => {
    await flush();
  });
}

// ========================================
// Example 10: Custom Logger Wrapper
// ========================================

class CustomLogger {
  constructor(config) {
    this.logger = initErrorLogger(config);
    this.errorCount = 0;
  }

  trackError(error, context = {}) {
    this.errorCount++;
    
    logError(error, {
      ...context,
      errorNumber: this.errorCount,
      timestamp: new Date().toISOString()
    });
  }

  trackWarning(message, context = {}) {
    logMessage(message, 'warning', context);
  }

  trackInfo(message, context = {}) {
    logMessage(message, 'info', context);
  }

  getErrorCount() {
    return this.errorCount;
  }

  async flush() {
    await flush();
  }

  destroy() {
    destroyErrorLogger();
  }
}

// Usage
const customLogger = new CustomLogger({
  endpoint: 'https://api.example.com/errors',
  appName: 'my-app',
  environment: 'production'
});

// ========================================
// Example 11: Rate Limiting Errors
// ========================================

class RateLimitedLogger {
  constructor(config, maxErrorsPerMinute = 60) {
    this.logger = initErrorLogger(config);
    this.errorTimestamps = [];
    this.maxErrorsPerMinute = maxErrorsPerMinute;
  }

  shouldLogError() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Remove old timestamps
    this.errorTimestamps = this.errorTimestamps.filter(ts => ts > oneMinuteAgo);
    
    return this.errorTimestamps.length < this.maxErrorsPerMinute;
  }

  logError(error, context = {}) {
    if (this.shouldLogError()) {
      this.errorTimestamps.push(Date.now());
      logError(error, context);
    } else {
      console.warn('Error rate limit exceeded, error not logged:', error.message);
    }
  }
}

// ========================================
// Helper Functions
// ========================================

function getUserId() {
  // Get from your auth system
  return localStorage.getItem('userId') || 'anonymous';
}

function getSessionId() {
  // Generate or retrieve session ID
  let sessionId = sessionStorage.getItem('sessionId');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('sessionId', sessionId);
  }
  return sessionId;
}

// ========================================
// Exports
// ========================================

export {
  productionConfig,
  developmentConfig,
  dualTransportConfig,
  enrichErrorContext,
  ErrorBoundary,
  fetchDataWithErrorHandling,
  handleFormSubmit,
  APIClient,
  setupPageUnloadHandler,
  CustomLogger,
  RateLimitedLogger
};
