# Logging Configuration

This project uses Pino for structured logging with support for both console and file outputs.

## Environment Variables

### Required Variables
- `NODE_ENV`: Environment (development, production, test)
- `LOG_LEVEL`: Log level (trace, debug, info, warn, error, fatal, silent)

### Optional Variables
- `LOG_FILE_PATH`: Directory path for log files (default: `./logs`)
- `ENABLE_FILE_LOGGING`: Enable file logging (default: `false`)

## Configuration Examples

### Development (Console Only)
```env
NODE_ENV=development
LOG_LEVEL=debug
ENABLE_FILE_LOGGING=false
```

### Production with File Logging
```env
NODE_ENV=production
LOG_LEVEL=info
LOG_FILE_PATH=/var/log/app
ENABLE_FILE_LOGGING=true
```

### Development with File Logging
```env
NODE_ENV=development
LOG_LEVEL=debug
LOG_FILE_PATH=./logs
ENABLE_FILE_LOGGING=true
```

## Features

### Console Logging
- **Development**: Pretty-printed, colorized output with timestamps
- **Production**: Structured JSON output to stdout

### File Logging
- Daily rotating log files named `app-YYYY-MM-DD.log`
- Automatic directory creation
- Append mode (logs persist across restarts)
- Structured JSON format

### HTTP Request Logging
- Automatic request/response logging via middleware
- Sanitized headers (authorization tokens redacted)
- Custom log levels based on response status
- Health check endpoint logs skipped in production

## Usage

```typescript
import { logger, logInfo, logError, createServiceLogger } from './logger';

// Basic logging
logger.info('Application started');
logger.error({ err: error }, 'Database connection failed');

// Utility functions
logInfo('User created', { userId: 123 });
logError(error, { context: 'authentication' });

// Service-specific logger
const serviceLogger = createServiceLogger('user-service');
serviceLogger.debug('Processing user request');
```

## Log File Structure

When file logging is enabled, logs are written to:
```
{LOG_FILE_PATH}/app-{YYYY-MM-DD}.log
```

Example: `./logs/app-2024-01-15.log`

## Transport Implementation

Uses Pino's built-in `pino/file` transport for reliable file logging:
- Automatic directory creation before logging
- JSON structured output to files
- Efficient async file operations
- Daily log file rotation based on filename pattern