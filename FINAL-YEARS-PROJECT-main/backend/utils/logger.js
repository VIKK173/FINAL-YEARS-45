const fs = require('fs');
const path = require('path');

/**
 * Simple Logger Utility for ServiceHub Backend
 * Provides structured logging with different levels
 */

class Logger {
  constructor() {
    this.logLevel = process.env.LOG_LEVEL || 'info';
    this.logFile = process.env.LOG_FILE || 'logs/app.log';
    
    // Create logs directory if it doesn't exist
    this.ensureLogDirectory();
    
    // Define log levels with priorities
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3,
    };
  }

  /**
   * Ensure log directory exists
   */
  ensureLogDirectory() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  /**
   * Check if log level should be printed
   */
  shouldLog(level) {
    return this.levels[level] <= this.levels[this.logLevel];
  }

  /**
   * Format log message
   */
  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaString = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaString}`;
  }

  /**
   * Write to file and console
   */
  writeLog(formattedMessage) {
    // Console output
    console.log(formattedMessage);
    
    // File output (only in production or if LOG_FILE is set)
    if (process.env.NODE_ENV === 'production' || process.env.LOG_FILE) {
      try {
        fs.appendFileSync(this.logFile, formattedMessage + '\n');
      } catch (error) {
        console.error('Failed to write to log file:', error);
      }
    }
  }

  /**
   * Error level logging
   */
  error(message, meta = {}) {
    if (this.shouldLog('error')) {
      const formattedMessage = this.formatMessage('error', message, meta);
      this.writeLog(formattedMessage);
    }
  }

  /**
   * Warning level logging
   */
  warn(message, meta = {}) {
    if (this.shouldLog('warn')) {
      const formattedMessage = this.formatMessage('warn', message, meta);
      this.writeLog(formattedMessage);
    }
  }

  /**
   * Info level logging
   */
  info(message, meta = {}) {
    if (this.shouldLog('info')) {
      const formattedMessage = this.formatMessage('info', message, meta);
      this.writeLog(formattedMessage);
    }
  }

  /**
   * Debug level logging
   */
  debug(message, meta = {}) {
    if (this.shouldLog('debug')) {
      const formattedMessage = this.formatMessage('debug', message, meta);
      this.writeLog(formattedMessage);
    }
  }

  /**
   * HTTP request logging
   */
  http(req, res, responseTime) {
    const message = `${req.method} ${req.originalUrl} ${res.statusCode} - ${responseTime}ms`;
    const meta = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
    };
    
    if (res.statusCode >= 400) {
      this.warn(message, meta);
    } else {
      this.info(message, meta);
    }
  }

  /**
   * Security event logging
   */
  security(message, meta = {}) {
    const securityMeta = {
      ...meta,
      type: 'security',
      timestamp: new Date().toISOString(),
    };
    this.warn(`SECURITY: ${message}`, securityMeta);
  }

  /**
   * Database operation logging
   */
  database(operation, collection, meta = {}) {
    const dbMeta = {
      ...meta,
      operation,
      collection,
      type: 'database',
    };
    this.debug(`DB: ${operation} on ${collection}`, dbMeta);
  }

  /**
   * Authentication event logging
   */
  auth(event, userId = null, meta = {}) {
    const authMeta = {
      ...meta,
      event,
      userId,
      type: 'auth',
    };
    this.info(`AUTH: ${event}${userId ? ` by user ${userId}` : ''}`, authMeta);
  }
}

// Create and export singleton instance
const logger = new Logger();

module.exports = logger;
