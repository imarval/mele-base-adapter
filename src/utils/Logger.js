/**
 * Logger Utility
 * Configurable logging with multiple transports
 */

const winston = require('winston');
const path = require('path');

class Logger {
  constructor(config = {}) {
    this.config = {
      level: config.level || 'info',
      format: config.format || 'json',
      console: config.console || { enabled: true, colorize: true },
      file: config.file || { enabled: false },
      ...config
    };

    this.logger = this._createLogger();
  }

  /**
   * Creates Winston logger instance
   */
  _createLogger() {
    const transports = [];

    // Console transport
    if (this.config.console.enabled) {
      const consoleFormat = this.config.console.colorize
        ? winston.format.combine(
            winston.format.colorize(),
            winston.format.timestamp(),
            winston.format.printf(({ timestamp, level, message, ...meta }) => {
              const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
              return `${timestamp} [${level}]: ${message}${metaStr}`;
            })
          )
        : winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          );

      transports.push(
        new winston.transports.Console({
          format: consoleFormat
        })
      );
    }

    // File transport
    if (this.config.file.enabled) {
      transports.push(
        new winston.transports.File({
          filename: this.config.file.filename,
          maxsize: this._parseSize(this.config.file.maxSize || '10m'),
          maxFiles: this.config.file.maxFiles || 5,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          )
        })
      );
    }

    return winston.createLogger({
      level: this.config.level,
      transports,
      exitOnError: false,
      // Global format
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      )
    });
  }

  /**
   * Parses size string to bytes
   */
  _parseSize(sizeStr) {
    const units = {
      b: 1,
      k: 1024,
      m: 1024 * 1024,
      g: 1024 * 1024 * 1024
    };
    
    const match = sizeStr.toLowerCase().match(/^(\d+)([bkmg])?$/);
    if (!match) return 10 * 1024 * 1024; // Default 10MB
    
    const size = parseInt(match[1]);
    const unit = match[2] || 'b';
    
    return size * units[unit];
  }

  /**
   * Log error message
   */
  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  /**
   * Log warning message
   */
  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  /**
   * Log info message
   */
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  /**
   * Log debug message
   */
  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  /**
   * Log verbose message
   */
  verbose(message, meta = {}) {
    this.logger.verbose(message, meta);
  }

  /**
   * Log silly message
   */
  silly(message, meta = {}) {
    this.logger.silly(message, meta);
  }

  /**
   * Creates child logger with additional context
   */
  child(context = {}) {
    return {
      error: (message, meta = {}) => this.error(message, { ...context, ...meta }),
      warn: (message, meta = {}) => this.warn(message, { ...context, ...meta }),
      info: (message, meta = {}) => this.info(message, { ...context, ...meta }),
      debug: (message, meta = {}) => this.debug(message, { ...context, ...meta }),
      verbose: (message, meta = {}) => this.verbose(message, { ...context, ...meta }),
      silly: (message, meta = {}) => this.silly(message, { ...context, ...meta })
    };
  }

  /**
   * Sets log level
   */
  setLevel(level) {
    this.logger.level = level;
  }

  /**
   * Gets current log level
   */
  getLevel() {
    return this.logger.level;
  }

  /**
   * Adds new transport
   */
  addTransport(transport) {
    this.logger.add(transport);
  }

  /**
   * Removes transport
   */
  removeTransport(transport) {
    this.logger.remove(transport);
  }

  /**
   * Gets underlying Winston logger
   */
  getWinstonLogger() {
    return this.logger;
  }
}

// Factory function to create logger instances
function createLogger(config = {}) {
  return new Logger(config);
}

module.exports = {
  Logger,
  createLogger
};