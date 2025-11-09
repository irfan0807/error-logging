# Getting Started with @tetrabillboard/error-logger

## Quick Setup Guide

### 1. Installation

```bash
cd error-logger
npm install
```

### 2. Build the Package

```bash
npm run build
```

This will:
- Compile TypeScript to JavaScript
- Generate type definitions (.d.ts files)
- Output to the `dist/` directory

### 3. Test Locally

#### Option A: Use the Demo HTML

1. Build the package first: `npm run build`
2. Open `example.html` in your browser
3. Open browser DevTools Console to see debug logs
4. Click the buttons to test different error scenarios

#### Option B: Link Locally for Testing in Another Project

```bash
# In the error-logger directory
npm link

# In your test project
npm link @tetrabillboard/error-logger
```

### 4. Publish to NPM

```bash
# Login to NPM (first time only)
npm login

# Publish
npm publish --access public
```

## Project Structure

```
error-logger/
├── src/
│   ├── index.ts              # Main entry point & public API
│   ├── types.ts              # TypeScript interfaces
│   ├── error-logger.ts       # Core error logger class
│   ├── transport.ts          # HTTP transport
│   ├── s3-transport.ts       # S3 transport
│   └── utils.ts              # Utility functions
├── dist/                     # Build output (generated)
├── package.json
├── tsconfig.json
├── README.md
├── CHANGELOG.md
├── LICENSE
└── example.html              # Demo page
```

## Configuration Examples

### Minimal Setup

```javascript
import { initErrorLogger } from '@tetrabillboard/error-logger';

initErrorLogger({
  endpoint: 'https://api.tetrabillboard.com/log-error',
  appName: 'cart-app',
  environment: 'production'
});
```

### Full Configuration

```javascript
import { initErrorLogger } from '@tetrabillboard/error-logger';

initErrorLogger({
  // Transport
  endpoint: 'https://api.tetrabillboard.com/log-error',
  
  // App info
  appName: 'cart-app',
  environment: 'production',
  release: 'v1.2.3',
  
  // Batching
  batch: true,
  batchSize: 10,
  batchInterval: 5000,
  
  // Options
  debug: false,
  maxRetries: 3,
  autoCaptureErrors: true,
  
  // Custom headers
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'X-API-Key': 'your-api-key'
  },
  
  // S3 (optional)
  s3: {
    presignedUrl: 'https://bucket.s3.amazonaws.com/...?signature=...'
  },
  
  // Error filtering
  beforeSend: (payload) => {
    // Ignore third-party errors
    if (payload.message.includes('third-party-script')) {
      return false;
    }
    
    // Add user info
    payload.context = {
      ...payload.context,
      userId: getCurrentUserId(),
      sessionId: getSessionId()
    };
    
    return payload;
  }
});
```

## Backend Implementation Example

### Express.js

```javascript
const express = require('express');
const app = express();

app.use(express.json());

app.post('/log-error', (req, res) => {
  const payload = req.body;
  
  // Handle single error
  if (payload.message) {
    console.error('[ERROR]', {
      app: payload.appName,
      env: payload.environment,
      message: payload.message,
      stack: payload.stack,
      url: payload.url,
      timestamp: payload.timestamp
    });
    
    // TODO: Store in database, forward to monitoring service, etc.
  }
  
  // Handle batch
  if (payload.errors && Array.isArray(payload.errors)) {
    console.error('[BATCH]', `Received ${payload.errors.length} errors`);
    payload.errors.forEach(error => {
      // Process each error
    });
  }
  
  res.status(200).json({ success: true });
});

app.listen(3000, () => {
  console.log('Error logging server running on port 3000');
});
```

### AWS Lambda (Serverless)

```javascript
exports.handler = async (event) => {
  const body = JSON.parse(event.body);
  
  // Single error
  if (body.message) {
    await saveToDatabase(body);
  }
  
  // Batch errors
  if (body.errors) {
    await Promise.all(body.errors.map(error => saveToDatabase(error)));
  }
  
  return {
    statusCode: 200,
    body: JSON.stringify({ success: true })
  };
};
```

## Framework Integration Examples

### React

```jsx
// App.js
import { useEffect } from 'react';
import { initErrorLogger } from '@tetrabillboard/error-logger';

function App() {
  useEffect(() => {
    initErrorLogger({
      endpoint: 'https://api.example.com/errors',
      appName: 'react-app',
      environment: process.env.NODE_ENV,
      release: process.env.REACT_APP_VERSION
    });
  }, []);
  
  return <div>Your App</div>;
}
```

### Vue 3

```javascript
// main.js
import { createApp } from 'vue';
import { initErrorLogger, logError } from '@tetrabillboard/error-logger';
import App from './App.vue';

const app = createApp(App);

initErrorLogger({
  endpoint: 'https://api.example.com/errors',
  appName: 'vue-app',
  environment: import.meta.env.MODE
});

app.config.errorHandler = (err, vm, info) => {
  logError(err, { component: vm?.$options.name, info });
};

app.mount('#app');
```

### Angular

```typescript
// app.module.ts
import { ErrorHandler, NgModule } from '@angular/core';
import { initErrorLogger, logError } from '@tetrabillboard/error-logger';

class GlobalErrorHandler implements ErrorHandler {
  handleError(error: Error) {
    logError(error);
    console.error(error);
  }
}

initErrorLogger({
  endpoint: 'https://api.example.com/errors',
  appName: 'angular-app',
  environment: 'production'
});

@NgModule({
  providers: [
    { provide: ErrorHandler, useClass: GlobalErrorHandler }
  ]
})
export class AppModule { }
```

## Troubleshooting

### Errors not being sent

1. Check browser console for debug logs (set `debug: true`)
2. Verify network requests in DevTools Network tab
3. Ensure endpoint URL is correct and CORS is configured
4. Check that `autoCaptureErrors` is not set to `false`

### TypeScript errors

1. Make sure TypeScript version is 5.0+
2. Run `npm run build` to check for compilation errors
3. Verify `tsconfig.json` has correct lib settings

### Batch not flushing

1. Check `batchSize` - errors may not reach threshold
2. Check `batchInterval` - may be too long
3. Call `flush()` manually before page unload

## Support

For questions and issues:
- GitHub: https://github.com/tetrabillboard/error-logger/issues
- Email: support@tetrabillboard.com
