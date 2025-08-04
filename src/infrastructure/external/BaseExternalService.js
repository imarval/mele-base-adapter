/**
 * Base External Service Implementation
 * Template implementation for custom external applications
 */

const IExternalService = require('../../domain/interfaces/IExternalService');

class BaseExternalService extends IExternalService {
  constructor(config, logger) {
    super();
    this.config = config;
    this.logger = logger;
    this.isServiceConnected = false;
    this.lastHealthCheck = null;
    this.connectionDetails = null;
    
    // Override these in your custom implementation
    this.serviceName = 'BaseExternalService';
    this.serviceVersion = '1.0.0';
    this.supportedEntityTypes = ['Custom'];
    this.capabilities = {
      supportsCreate: true,
      supportsUpdate: true,
      supportsDelete: true,
      supportsSearch: true,
      supportsBulkOperations: false,
      supportsWebhooks: false,
      supportsTransactions: false,
      maxBatchSize: 100,
      rateLimitPerMinute: 60
    };
  }

  /**
   * Connects to the external service
   * Override this method in your custom implementation
   */
  async connect(config) {
    try {
      this.logger.info('Connecting to external service', {
        service: this.serviceName,
        config: this._sanitizeConfig(config)
      });

      // Default implementation - override this
      this.connectionDetails = {
        connectedAt: new Date(),
        config: this._sanitizeConfig(config || this.config)
      };

      this.isServiceConnected = true;
      
      this.logger.info('Connected to external service', {
        service: this.serviceName
      });

      return true;

    } catch (error) {
      this.logger.error('Failed to connect to external service', {
        service: this.serviceName,
        error: error.message
      });
      
      this.isServiceConnected = false;
      return false;
    }
  }

  /**
   * Disconnects from the external service
   */
  async disconnect() {
    try {
      this.logger.info('Disconnecting from external service', {
        service: this.serviceName
      });

      // Override this method in your custom implementation
      this.isServiceConnected = false;
      this.connectionDetails = null;
      
      this.logger.info('Disconnected from external service', {
        service: this.serviceName
      });

    } catch (error) {
      this.logger.error('Error disconnecting from external service', {
        service: this.serviceName,
        error: error.message
      });
    }
  }

  /**
   * Checks if connected to the external service
   */
  isConnected() {
    return this.isServiceConnected;
  }

  /**
   * Tests the connection to the external service
   */
  async testConnection() {
    try {
      // Override this method in your custom implementation
      const result = {
        success: this.isServiceConnected,
        timestamp: new Date().toISOString(),
        service: this.serviceName,
        version: this.serviceVersion,
        responseTime: 0
      };

      if (this.isServiceConnected) {
        result.message = 'Connection test successful';
        result.details = this.connectionDetails;
      } else {
        result.message = 'Service not connected';
      }

      return result;

    } catch (error) {
      return {
        success: false,
        timestamp: new Date().toISOString(),
        service: this.serviceName,
        message: 'Connection test failed',
        error: error.message
      };
    }
  }

  /**
   * Creates a record in the external service
   * Override this method in your custom implementation
   */
  async createRecord(entityType, data, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Creating record in external service', {
        entityType,
        dataKeys: Object.keys(data),
        options
      });

      // Default implementation - override this
      const record = {
        id: this._generateId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.logger.info('Record created in external service', {
        entityType,
        recordId: record.id
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to create record in external service', {
        entityType,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Updates a record in the external service
   * Override this method in your custom implementation
   */
  async updateRecord(entityType, externalId, data, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Updating record in external service', {
        entityType,
        externalId,
        dataKeys: Object.keys(data),
        options
      });

      // Default implementation - override this
      const record = {
        id: externalId,
        ...data,
        updatedAt: new Date().toISOString()
      };

      this.logger.info('Record updated in external service', {
        entityType,
        recordId: externalId
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to update record in external service', {
        entityType,
        externalId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Deletes a record in the external service
   * Override this method in your custom implementation
   */
  async deleteRecord(entityType, externalId, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Deleting record in external service', {
        entityType,
        externalId,
        options
      });

      // Default implementation - override this
      this.logger.info('Record deleted in external service', {
        entityType,
        recordId: externalId
      });

      return true;

    } catch (error) {
      this.logger.error('Failed to delete record in external service', {
        entityType,
        externalId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets a record from the external service
   * Override this method in your custom implementation
   */
  async getRecord(entityType, externalId, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Getting record from external service', {
        entityType,
        externalId,
        options
      });

      // Default implementation - override this
      const record = {
        id: externalId,
        entityType,
        // Add default fields here
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.logger.debug('Record retrieved from external service', {
        entityType,
        recordId: externalId
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to get record from external service', {
        entityType,
        externalId,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Searches for records in the external service
   * Override this method in your custom implementation
   */
  async searchRecords(entityType, criteria, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      const { limit = 100, offset = 0 } = options;

      this.logger.debug('Searching records in external service', {
        entityType,
        criteria,
        limit,
        offset
      });

      // Default implementation - override this
      const records = [];

      this.logger.debug('Records found in external service', {
        entityType,
        count: records.length
      });

      return records;

    } catch (error) {
      this.logger.error('Failed to search records in external service', {
        entityType,
        criteria,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Upserts a record (create or update) in the external service
   */
  async upsertRecord(entityType, data, matchFields, options = {}) {
    try {
      // Try to find existing record
      const searchCriteria = {};
      matchFields.forEach(field => {
        if (data[field]) {
          searchCriteria[field] = data[field];
        }
      });

      const existingRecords = await this.searchRecords(entityType, searchCriteria, { limit: 1 });

      if (existingRecords.length > 0) {
        // Update existing record
        const existingRecord = existingRecords[0];
        const updatedRecord = await this.updateRecord(entityType, existingRecord.id, data, options);
        
        return {
          record: updatedRecord,
          created: false
        };
      } else {
        // Create new record
        const createdRecord = await this.createRecord(entityType, data, options);
        
        return {
          record: createdRecord,
          created: true
        };
      }

    } catch (error) {
      this.logger.error('Failed to upsert record in external service', {
        entityType,
        matchFields,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Bulk creates records in the external service
   */
  async bulkCreateRecords(entityType, records, options = {}) {
    if (!this.capabilities.supportsBulkOperations) {
      // Fallback to individual creates
      const results = [];
      for (const record of records) {
        try {
          const result = await this.createRecord(entityType, record, options);
          results.push({ success: true, record: result });
        } catch (error) {
          results.push({ success: false, error: error.message, record });
        }
      }
      return results;
    }

    // Override this method in your custom implementation for true bulk operations
    throw new Error('Bulk operations not implemented');
  }

  /**
   * Bulk updates records in the external service
   */
  async bulkUpdateRecords(entityType, records, options = {}) {
    if (!this.capabilities.supportsBulkOperations) {
      // Fallback to individual updates
      const results = [];
      for (const record of records) {
        try {
          const result = await this.updateRecord(entityType, record.id, record, options);
          results.push({ success: true, record: result });
        } catch (error) {
          results.push({ success: false, error: error.message, record });
        }
      }
      return results;
    }

    // Override this method in your custom implementation for true bulk operations
    throw new Error('Bulk operations not implemented');
  }

  /**
   * Bulk deletes records in the external service
   */
  async bulkDeleteRecords(entityType, externalIds, options = {}) {
    if (!this.capabilities.supportsBulkOperations) {
      // Fallback to individual deletes
      const results = [];
      for (const externalId of externalIds) {
        try {
          const success = await this.deleteRecord(entityType, externalId, options);
          results.push({ success, externalId });
        } catch (error) {
          results.push({ success: false, error: error.message, externalId });
        }
      }
      return results;
    }

    // Override this method in your custom implementation for true bulk operations
    throw new Error('Bulk operations not implemented');
  }

  /**
   * Gets supported entity types
   */
  async getSupportedEntityTypes() {
    return this.supportedEntityTypes;
  }

  /**
   * Gets schema for an entity type
   * Override this method in your custom implementation
   */
  async getEntitySchema(entityType) {
    this._validateEntityType(entityType);

    // Default schema - override this
    return {
      entityType,
      fields: {
        id: { type: 'string', required: true, description: 'Unique identifier' },
        name: { type: 'string', required: false, description: 'Display name' },
        description: { type: 'string', required: false, description: 'Description' },
        createdAt: { type: 'datetime', required: true, description: 'Creation timestamp' },
        updatedAt: { type: 'datetime', required: true, description: 'Last update timestamp' }
      },
      operations: {
        create: this.capabilities.supportsCreate,
        update: this.capabilities.supportsUpdate,
        delete: this.capabilities.supportsDelete,
        search: this.capabilities.supportsSearch
      }
    };
  }

  /**
   * Validates record data against schema
   */
  async validateRecord(entityType, data) {
    try {
      const schema = await this.getEntitySchema(entityType);
      const errors = [];

      // Basic validation
      for (const [fieldName, fieldDef] of Object.entries(schema.fields)) {
        if (fieldDef.required && (data[fieldName] === undefined || data[fieldName] === null)) {
          errors.push(`Required field '${fieldName}' is missing`);
        }
      }

      return {
        isValid: errors.length === 0,
        errors
      };

    } catch (error) {
      return {
        isValid: false,
        errors: [`Validation error: ${error.message}`]
      };
    }
  }

  /**
   * Gets service capabilities and limits
   */
  async getServiceCapabilities() {
    return {
      serviceName: this.serviceName,
      serviceVersion: this.serviceVersion,
      capabilities: this.capabilities,
      supportedEntityTypes: this.supportedEntityTypes,
      limits: {
        maxBatchSize: this.capabilities.maxBatchSize,
        rateLimitPerMinute: this.capabilities.rateLimitPerMinute
      }
    };
  }

  /**
   * Gets service health status
   */
  async getServiceHealth() {
    try {
      const testResult = await this.testConnection();
      this.lastHealthCheck = new Date();

      return {
        status: testResult.success ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        service: this.serviceName,
        version: this.serviceVersion,
        connected: this.isServiceConnected,
        lastHealthCheck: this.lastHealthCheck.toISOString(),
        details: testResult
      };

    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        service: this.serviceName,
        error: error.message
      };
    }
  }

  /**
   * Gets service metrics
   */
  async getServiceMetrics() {
    return {
      service: this.serviceName,
      timestamp: new Date().toISOString(),
      connected: this.isServiceConnected,
      connectionUptime: this.connectionDetails?.connectedAt 
        ? Date.now() - new Date(this.connectionDetails.connectedAt).getTime()
        : 0,
      lastHealthCheck: this.lastHealthCheck?.toISOString(),
      // Add custom metrics here
      customMetrics: {}
    };
  }

  /**
   * Executes a custom operation
   * Override this method in your custom implementation
   */
  async executeCustomOperation(operation, parameters, options = {}) {
    throw new Error(`Custom operation '${operation}' not implemented`);
  }

  /**
   * Sets up webhooks in the external service
   */
  async setupWebhooks(webhookUrl, events, options = {}) {
    if (!this.capabilities.supportsWebhooks) {
      throw new Error('Webhooks not supported by this service');
    }

    // Override this method in your custom implementation
    throw new Error('Webhook setup not implemented');
  }

  /**
   * Removes webhooks from the external service
   */
  async removeWebhooks(webhookId) {
    if (!this.capabilities.supportsWebhooks) {
      throw new Error('Webhooks not supported by this service');
    }

    // Override this method in your custom implementation
    throw new Error('Webhook removal not implemented');
  }

  /**
   * Authenticates with the external service
   */
  async authenticate(credentials) {
    // Override this method in your custom implementation
    return {
      success: true,
      token: null,
      expiresAt: null,
      message: 'Authentication not implemented'
    };
  }

  /**
   * Refreshes authentication token if applicable
   */
  async refreshAuthentication() {
    // Override this method in your custom implementation
    return {
      success: true,
      token: null,
      expiresAt: null,
      message: 'Token refresh not implemented'
    };
  }

  /**
   * Gets current authentication status
   */
  async getAuthenticationStatus() {
    return {
      authenticated: this.isServiceConnected,
      tokenValid: true,
      expiresAt: null,
      message: 'Authentication status check not implemented'
    };
  }

  /**
   * Ensures service is connected
   */
  _ensureConnected() {
    if (!this.isServiceConnected) {
      throw new Error('External service not connected');
    }
  }

  /**
   * Validates entity type
   */
  _validateEntityType(entityType) {
    if (!this.supportedEntityTypes.includes(entityType)) {
      throw new Error(`Unsupported entity type: ${entityType}`);
    }
  }

  /**
   * Generates a unique ID
   */
  _generateId() {
    return `${this.serviceName.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Sanitizes config for logging
   */
  _sanitizeConfig(config) {
    if (!config) return {};
    
    const sanitized = { ...config };
    
    // Remove sensitive fields
    const sensitiveFields = ['password', 'secret', 'key', 'token', 'apiKey', 'auth'];
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '***';
      }
    });

    return sanitized;
  }
}

module.exports = BaseExternalService;