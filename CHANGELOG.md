# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-01-09

### Added
- Initial release
- Automatic error capture for `window.onerror`, `console.error`, and unhandled promise rejections
- Backend endpoint transport with retry logic
- AWS S3 transport with presigned URL support
- Error batching with configurable size and interval
- TypeScript support with full type definitions
- Custom error filtering with `beforeSend` hook
- Debug mode for development
- Exponential backoff retry mechanism
- Framework-agnostic implementation
- Zero dependencies
