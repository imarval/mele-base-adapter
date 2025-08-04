/**
 * Custom External Service Example
 * Demonstrates how to create and use a custom external service implementation
 */

const { BaseAdapter, BaseExternalService } = require('../index');

// Custom external service implementation
class MyCustomService extends BaseExternalService {
  constructor(config, logger) {
    super(config, logger);
    
    // Override service details
    this.serviceName = 'MyCustomService';
    this.serviceVersion = '2.0.0';
    this.supportedEntityTypes = ['Product', 'User', 'Order'];
    
    // Custom configuration
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl;
    this.httpClient = null;
  }

  /**
   * Connect to your custom service
   */
  async connect(config) {
    try {
      this.logger.info('Connecting to My Custom Service', {
        baseUrl: config.baseUrl
      });

      // Initialize HTTP client (using axios, fetch, etc.)
      // For this example, we'll simulate a connection
      this.httpClient = {
        baseURL: config.baseUrl,
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      };

      // Test connection with a health check call
      const healthCheck = await this.testConnection();
      
      if (healthCheck.success) {
        this.isServiceConnected = true;
        this.connectionDetails = {
          connectedAt: new Date(),
          baseUrl: config.baseUrl,
          apiVersion: '2.0'
        };

        this.logger.info('Successfully connected to My Custom Service');
        return true;
      } else {
        throw new Error('Health check failed');
      }

    } catch (error) {
      this.logger.error('Failed to connect to My Custom Service', {
        error: error.message
      });
      return false;
    }
  }

  /**
   * Test connection to your service
   */
  async testConnection() {
    try {
      // Simulate API call to your service
      // In real implementation, make actual HTTP request
      this.logger.debug('Testing connection to My Custom Service');
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return {
        success: true,
        timestamp: new Date().toISOString(),
        service: this.serviceName,
        version: this.serviceVersion,
        responseTime: 100,
        message: 'Connection test successful'
      };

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
   * Create a record in your custom service
   */
  async createRecord(entityType, data, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Creating record in My Custom Service', {
        entityType,
        dataKeys: Object.keys(data)
      });

      // Simulate API call to create record
      // In real implementation:
      // const response = await axios.post(`${this.baseUrl}/${entityType}`, data, {
      //   headers: this.httpClient.headers
      // });

      const record = {
        id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...data,
        entityType,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        source: 'MyCustomService'
      };

      this.logger.info('Record created in My Custom Service', {
        entityType,
        recordId: record.id
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to create record in My Custom Service', {
        entityType,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Update a record in your custom service
   */
  async updateRecord(entityType, externalId, data, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Updating record in My Custom Service', {
        entityType,
        externalId,
        dataKeys: Object.keys(data)
      });

      // Simulate API call to update record
      const record = {
        id: externalId,
        ...data,
        entityType,
        updatedAt: new Date().toISOString(),
        source: 'MyCustomService'
      };

      this.logger.info('Record updated in My Custom Service', {
        entityType,
        recordId: externalId
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to update record in My Custom Service', {
        entityType,
        externalId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Get a record from your custom service
   */
  async getRecord(entityType, externalId, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      this.logger.debug('Getting record from My Custom Service', {
        entityType,
        externalId
      });

      // Simulate API call to get record
      const record = {
        id: externalId,
        entityType,
        name: `Sample ${entityType}`,
        description: `This is a sample ${entityType} record`,
        createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        updatedAt: new Date().toISOString(),
        source: 'MyCustomService'
      };

      this.logger.debug('Record retrieved from My Custom Service', {
        entityType,
        recordId: externalId
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to get record from My Custom Service', {
        entityType,
        externalId,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Search for records in your custom service
   */
  async searchRecords(entityType, criteria, options = {}) {
    this._ensureConnected();
    this._validateEntityType(entityType);

    try {
      const { limit = 100, offset = 0 } = options;

      this.logger.debug('Searching records in My Custom Service', {
        entityType,
        criteria,
        limit,
        offset
      });

      // Simulate API call to search records
      const records = [];
      
      // Generate some sample records based on criteria
      const recordCount = Math.min(5, limit); // Return up to 5 sample records
      
      for (let i = 0; i < recordCount; i++) {
        records.push({
          id: `search_result_${i + 1}`,
          entityType,
          name: `${entityType} ${i + 1}`,
          description: `Sample ${entityType} record ${i + 1}`,
          createdAt: new Date(Date.now() - (i * 3600000)).toISOString(),
          updatedAt: new Date().toISOString(),
          source: 'MyCustomService',
          ...criteria // Include search criteria in results
        });
      }

      this.logger.debug('Records found in My Custom Service', {
        entityType,
        count: records.length
      });

      return records;

    } catch (error) {
      this.logger.error('Failed to search records in My Custom Service', {
        entityType,
        criteria,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Execute a custom operation specific to your service
   */
  async executeCustomOperation(operation, parameters, options = {}) {
    this._ensureConnected();

    try {
      this.logger.debug('Executing custom operation in My Custom Service', {
        operation,
        parameters
      });

      switch (operation) {
        case 'generateReport':
          return {
            success: true,
            reportId: `report_${Date.now()}`,
            reportUrl: `${this.baseUrl}/reports/report_${Date.now()}`,
            generatedAt: new Date().toISOString()
          };

        case 'syncInventory':
          return {
            success: true,
            syncedItems: parameters.items?.length || 0,
            syncId: `sync_${Date.now()}`,
            syncedAt: new Date().toISOString()
          };

        case 'calculateMetrics':
          return {
            success: true,
            metrics: {
              totalRecords: 150,
              activeRecords: 120,
              inactiveRecords: 30,
              averageProcessingTime: 250
            },
            calculatedAt: new Date().toISOString()
          };

        default:
          throw new Error(`Unsupported custom operation: ${operation}`);
      }

    } catch (error) {
      this.logger.error('Failed to execute custom operation', {
        operation,
        error: error.message
      });
      throw error;
    }
  }
}

async function main() {
  // Create custom external service instance
  const customService = new MyCustomService({
    baseUrl: 'https://api.mycustomservice.com',
    apiKey: 'your-api-key-here',
    timeout: 30000
  }, console);

  // Create adapter with custom external service
  const adapter = new BaseAdapter({
    app: {
      name: 'CustomServiceExample',
      version: '1.0.0'
    },
    signalR: {
      enabled: false // Disable SignalR for this example
    },
    webhook: {
      enabled: true,
      port: 3001
    },
    externalService: {
      enabled: true,
      config: {
        baseUrl: 'https://api.mycustomservice.com',
        apiKey: 'your-api-key-here'
      }
    },
    logging: {
      level: 'debug',
      console: { enabled: true, colorize: true }
    }
  });

  try {
    // Set the custom external service before starting
    adapter.setExternalService(customService);

    console.log('Starting BaseAdapter with custom external service...');
    await adapter.start();

    // Test the custom service
    setTimeout(async () => {
      try {
        console.log('\n--- Testing Custom External Service ---');

        // Test custom operation
        const reportResult = await customService.executeCustomOperation('generateReport', {
          type: 'monthly',
          format: 'pdf'
        });
        console.log('Generated Report:', reportResult);

        // Test record creation
        const product = await customService.createRecord('Product', {
          name: 'Custom Product',
          price: 29.99,
          category: 'Electronics'
        });
        console.log('Created Product:', product);

        // Test record search
        const searchResults = await customService.searchRecords('Product', {
          category: 'Electronics'
        }, { limit: 5 });
        console.log('Search Results:', searchResults);

      } catch (error) {
        console.error('Error testing custom service:', error.message);
      }
    }, 3000);

    console.log('Adapter with custom service is running...');
    console.log(`Webhook URL: http://localhost:3001/webhook/events`);
    console.log('Press Ctrl+C to stop');

  } catch (error) {
    console.error('Error starting adapter:', error.message);
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  MyCustomService,
  main
};