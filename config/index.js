/**
 * Configuration Manager
 * Loads and manages application configuration
 */

const config = require('config');
const path = require('path');
const fs = require('fs');

class ConfigManager {
  constructor() {
    this.config = config;
    this.environment = process.env.NODE_ENV || 'development';
  }

  /**
   * Gets configuration value by key
   * @param {string} key - Configuration key (supports dot notation)
   * @param {any} defaultValue - Default value if key not found
   * @returns {any} Configuration value
   */
  get(key, defaultValue = undefined) {
    try {
      return this.config.get(key);
    } catch (error) {
      if (defaultValue !== undefined) {
        return defaultValue;
      }
      throw error;
    }
  }

  /**
   * Checks if configuration key exists
   * @param {string} key - Configuration key
   * @returns {boolean} True if key exists
   */
  has(key) {
    return this.config.has(key);
  }

  /**
   * Gets all configuration
   * @returns {object} Complete configuration object
   */
  getAll() {
    return this.config.util.toObject(this.config);
  }

  /**
   * Gets application configuration
   * @returns {object} App configuration
   */
  getAppConfig() {
    return this.get('app', {
      name: 'BaseAdapter',
      version: '1.0.0',
      environment: this.environment,
      logLevel: 'info'
    });
  }

  /**
   * Gets SignalR configuration
   * @returns {object} SignalR configuration
   */
  getSignalRConfig() {
    return this.get('signalR', {
      enabled: false,
      url: 'http://localhost:5000/hubs/outbound-events',
      subscriptionId: 'default-tenant'
    });
  }

  /**
   * Gets Webhook configuration
   * @returns {object} Webhook configuration
   */
  getWebhookConfig() {
    return this.get('webhook', {
      enabled: false,
      host: '0.0.0.0',
      port: 3000
    });
  }

  /**
   * Gets database configuration
   * @returns {object} Database configuration
   */
  getDatabaseConfig() {
    const dbConfig = this.get('database', {});
    
    // Ensure data directories exist
    if (dbConfig.events?.path) {
      this._ensureDirectoryExists(path.dirname(dbConfig.events.path));
    }
    
    if (dbConfig.records?.path) {
      this._ensureDirectoryExists(path.dirname(dbConfig.records.path));
    }
    
    return dbConfig;
  }

  /**
   * Gets external service configuration
   * @returns {object} External service configuration
   */
  getExternalServiceConfig() {
    return this.get('externalService', {
      enabled: false,
      type: 'custom',
      config: {}
    });
  }

  /**
   * Gets processing configuration
   * @returns {object} Processing configuration
   */
  getProcessingConfig() {
    return this.get('processing', {
      batchSize: 10,
      concurrency: 5,
      timeout: 60000,
      processPendingOnStartup: true,
      maxRetries: 3,
      retryDelay: 5000
    });
  }

  /**
   * Gets logging configuration
   * @returns {object} Logging configuration
   */
  getLoggingConfig() {
    const loggingConfig = this.get('logging', {
      level: 'info',
      format: 'json',
      console: { enabled: true },
      file: { enabled: false }
    });

    // Ensure log directory exists if file logging is enabled
    if (loggingConfig.file?.enabled && loggingConfig.file?.filename) {
      this._ensureDirectoryExists(path.dirname(loggingConfig.file.filename));
    }

    return loggingConfig;
  }

  /**
   * Gets monitoring configuration
   * @returns {object} Monitoring configuration
   */
  getMonitoringConfig() {
    return this.get('monitoring', {
      enabled: false,
      metricsPort: 9090,
      healthEndpoint: '/health',
      metricsEndpoint: '/metrics'
    });
  }

  /**
   * Validates configuration
   * @returns {object} Validation result
   */
  validate() {
    const errors = [];
    const warnings = [];

    try {
      // Validate required configurations
      const signalRConfig = this.getSignalRConfig();
      const webhookConfig = this.getWebhookConfig();

      // At least one communication method should be enabled
      if (!signalRConfig.enabled && !webhookConfig.enabled) {
        errors.push('At least one communication method (SignalR or Webhook) must be enabled');
      }

      // Validate SignalR configuration
      if (signalRConfig.enabled) {
        if (!signalRConfig.url) {
          errors.push('SignalR URL is required when SignalR is enabled');
        }
        if (!signalRConfig.subscriptionId) {
          warnings.push('SignalR subscription ID not specified, using default');
        }
      }

      // Validate Webhook configuration
      if (webhookConfig.enabled) {
        if (!webhookConfig.port || webhookConfig.port < 1 || webhookConfig.port > 65535) {
          errors.push('Valid webhook port (1-65535) is required when webhook is enabled');
        }
      }

      // Validate database paths
      const dbConfig = this.getDatabaseConfig();
      if (dbConfig.events?.path) {
        const eventsDir = path.dirname(dbConfig.events.path);
        if (!this._canWriteToDirectory(eventsDir)) {
          errors.push(`Cannot write to events database directory: ${eventsDir}`);
        }
      }

      if (dbConfig.records?.path) {
        const recordsDir = path.dirname(dbConfig.records.path);
        if (!this._canWriteToDirectory(recordsDir)) {
          errors.push(`Cannot write to records database directory: ${recordsDir}`);
        }
      }

      // Validate external service configuration
      const externalConfig = this.getExternalServiceConfig();
      if (externalConfig.enabled) {
        if (!externalConfig.config?.baseUrl) {
          errors.push('External service base URL is required when external service is enabled');
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings
      };

    } catch (error) {
      return {
        isValid: false,
        errors: [`Configuration validation error: ${error.message}`],
        warnings
      };
    }
  }

  /**
   * Gets environment-specific override values
   * @returns {object} Environment overrides
   */
  getEnvironmentOverrides() {
    const overrides = {};

    // Environment variable mappings
    const envMappings = {
      'SIGNALR_URL': 'signalR.url',
      'SIGNALR_SUBSCRIPTION_ID': 'signalR.subscriptionId',
      'WEBHOOK_PORT': 'webhook.port',
      'WEBHOOK_HOST': 'webhook.host',
      'WEBHOOK_SECRET': 'webhook.secret',
      'DATABASE_EVENTS_PATH': 'database.events.path',
      'DATABASE_RECORDS_PATH': 'database.records.path',
      'EXTERNAL_SERVICE_URL': 'externalService.config.baseUrl',
      'EXTERNAL_SERVICE_TOKEN': 'externalService.config.auth.token',
      'LOG_LEVEL': 'logging.level',
      'LOG_FILE': 'logging.file.filename'
    };

    for (const [envVar, configPath] of Object.entries(envMappings)) {
      const envValue = process.env[envVar];
      if (envValue !== undefined) {
        this._setDeepProperty(overrides, configPath, this._parseEnvValue(envValue));
      }
    }

    return overrides;
  }

  /**
   * Merges environment overrides with configuration
   * @returns {object} Merged configuration
   */
  getMergedConfig() {
    const baseConfig = this.getAll();
    const envOverrides = this.getEnvironmentOverrides();
    
    return this._deepMerge(baseConfig, envOverrides);
  }

  /**
   * Ensures directory exists
   * @param {string} dirPath - Directory path
   */
  _ensureDirectoryExists(dirPath) {
    try {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
    } catch (error) {
      throw new Error(`Cannot create directory ${dirPath}: ${error.message}`);
    }
  }

  /**
   * Checks if directory is writable
   * @param {string} dirPath - Directory path
   * @returns {boolean} True if writable
   */
  _canWriteToDirectory(dirPath) {
    try {
      this._ensureDirectoryExists(dirPath);
      fs.accessSync(dirPath, fs.constants.W_OK);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Sets deep property in object
   * @param {object} obj - Target object
   * @param {string} path - Property path (dot notation)
   * @param {any} value - Value to set
   */
  _setDeepProperty(obj, path, value) {
    const keys = path.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!(key in current) || typeof current[key] !== 'object') {
        current[key] = {};
      }
      current = current[key];
    }
    
    current[keys[keys.length - 1]] = value;
  }

  /**
   * Deep merges two objects
   * @param {object} target - Target object
   * @param {object} source - Source object
   * @returns {object} Merged object
   */
  _deepMerge(target, source) {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this._deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  /**
   * Parses environment variable value
   * @param {string} value - Environment variable value
   * @returns {any} Parsed value
   */
  _parseEnvValue(value) {
    // Try to parse as JSON first
    if (value.startsWith('{') || value.startsWith('[')) {
      try {
        return JSON.parse(value);
      } catch (error) {
        // Fall through to other parsing
      }
    }

    // Parse boolean
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;

    // Parse number
    if (/^\d+$/.test(value)) return parseInt(value, 10);
    if (/^\d*\.?\d+$/.test(value)) return parseFloat(value);

    // Return as string
    return value;
  }
}

// Export singleton instance
module.exports = new ConfigManager();