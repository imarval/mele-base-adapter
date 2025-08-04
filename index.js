/**
 * BaseAdapter Main Entry Point
 * Integration client for custom Node.js applications
 */

const config = require('./config');
const { createLogger } = require('./src/utils/Logger');

// Domain
const IntegrationService = require('./src/domain/services/IntegrationService');

// Infrastructure
const SignalRClient = require('./src/infrastructure/signalr/SignalRClient');
const WebhookServer = require('./src/infrastructure/http/WebhookServer');
const EventRepository = require('./src/infrastructure/database/EventRepository');
const CustomRepository = require('./src/infrastructure/database/CustomRepository');
const BaseExternalService = require('./src/infrastructure/external/BaseExternalService');

// Application
const IntegrationOrchestrator = require('./src/application/services/IntegrationOrchestrator');

class BaseAdapter {
  constructor(customConfig = {}) {
    // Merge custom configuration
    this.config = { ...config.getMergedConfig(), ...customConfig };
    
    // Initialize logger
    this.logger = createLogger(this.config.logging);
    
    // Initialize components
    this.eventRepository = null;
    this.customRepository = null;
    this.signalRClient = null;
    this.webhookServer = null;
    this.externalService = null;
    this.integrationService = null;
    this.orchestrator = null;
    
    this.isInitialized = false;
    this.isRunning = false;
  }

  /**
   * Initializes the adapter with all components
   */
  async initialize() {
    try {
      this.logger.info('Initializing BaseAdapter', {
        version: this.config.app.version,
        environment: this.config.app.environment
      });

      // Validate configuration
      const validation = config.validate();
      if (!validation.isValid) {
        throw new Error(`Configuration validation failed: ${validation.errors.join(', ')}`);
      }

      if (validation.warnings.length > 0) {
        validation.warnings.forEach(warning => {
          this.logger.warn('Configuration warning', { warning });
        });
      }

      // Initialize repositories
      const dbConfig = config.getDatabaseConfig();
      this.eventRepository = new EventRepository(dbConfig.events?.path, this.logger);
      this.customRepository = new CustomRepository(dbConfig.records?.path, this.logger);

      await this.eventRepository.initialize();
      await this.customRepository.initialize();

      // Initialize SignalR client if enabled
      if (this.config.signalR?.enabled) {
        this.signalRClient = new SignalRClient(this.logger);
      }

      // Initialize webhook server if enabled
      if (this.config.webhook?.enabled) {
        this.webhookServer = new WebhookServer(this.logger);
      }

      // Initialize external service if enabled
      if (this.config.externalService?.enabled) {
        this.externalService = new BaseExternalService(
          this.config.externalService.config,
          this.logger
        );
      }

      // Initialize integration service
      this.integrationService = new IntegrationService(
        this.eventRepository,
        this.customRepository,
        this.externalService,
        this.logger
      );

      // Initialize orchestrator
      this.orchestrator = new IntegrationOrchestrator({
        integrationService: this.integrationService,
        eventRepository: this.eventRepository,
        customRepository: this.customRepository,
        signalRClient: this.signalRClient,
        webhookServer: this.webhookServer,
        externalService: this.externalService,
        logger: this.logger,
        config: this.config
      });

      await this.orchestrator.initialize();

      this.isInitialized = true;
      this.logger.info('BaseAdapter initialized successfully');

      return true;

    } catch (error) {
      this.logger.error('Failed to initialize BaseAdapter', {
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }

  /**
   * Starts the adapter
   */
  async start() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      if (this.isRunning) {
        this.logger.warn('BaseAdapter is already running');
        return;
      }

      this.logger.info('Starting BaseAdapter');

      await this.orchestrator.start();

      this.isRunning = true;
      this.logger.info('BaseAdapter started successfully');

      // Handle graceful shutdown
      this._setupGracefulShutdown();

    } catch (error) {
      this.logger.error('Failed to start BaseAdapter', {
        error: error.message,
        stack: error.stack
      });
      
      throw error;
    }
  }

  /**
   * Stops the adapter
   */
  async stop() {
    try {
      if (!this.isRunning) {
        this.logger.warn('BaseAdapter is not running');
        return;
      }

      this.logger.info('Stopping BaseAdapter');

      if (this.orchestrator) {
        await this.orchestrator.stop();
      }

      this.isRunning = false;
      this.logger.info('BaseAdapter stopped successfully');

    } catch (error) {
      this.logger.error('Error stopping BaseAdapter', {
        error: error.message
      });
    }
  }

  /**
   * Gets adapter status
   */
  async getStatus() {
    if (!this.orchestrator) {
      return {
        initialized: this.isInitialized,
        running: this.isRunning,
        message: 'Orchestrator not initialized'
      };
    }

    const orchestratorStatus = await this.orchestrator.getStatus();
    
    return {
      initialized: this.isInitialized,
      running: this.isRunning,
      config: {
        signalREnabled: this.config.signalR?.enabled || false,
        webhookEnabled: this.config.webhook?.enabled || false,
        externalServiceEnabled: this.config.externalService?.enabled || false
      },
      ...orchestratorStatus
    };
  }

  /**
   * Gets health status
   */
  async getHealth() {
    if (!this.orchestrator) {
      return {
        status: 'unhealthy',
        message: 'Orchestrator not initialized'
      };
    }

    return await this.orchestrator.getHealth();
  }

  /**
   * Manually processes an event
   */
  async processEvent(eventData) {
    if (!this.orchestrator) {
      throw new Error('Adapter not initialized');
    }

    const { IntegrationEvent } = require('./src/domain/entities/IntegrationEvent');
    const event = IntegrationEvent.fromIntegrationBridgeDto(eventData);
    
    return await this.orchestrator.processEvent(event);
  }

  /**
   * Retries failed events
   */
  async retryFailedEvents(options = {}) {
    if (!this.orchestrator) {
      throw new Error('Adapter not initialized');
    }

    return await this.orchestrator.retryFailedEvents(options);
  }

  /**
   * Gets processing statistics
   */
  async getStatistics(fromDate, toDate) {
    if (!this.orchestrator) {
      throw new Error('Adapter not initialized');
    }

    return await this.orchestrator.getStatistics(fromDate, toDate);
  }

  /**
   * Sets custom external service implementation
   */
  setExternalService(externalService) {
    if (this.isRunning) {
      throw new Error('Cannot set external service while adapter is running');
    }

    this.externalService = externalService;
    
    if (this.integrationService) {
      this.integrationService.externalService = externalService;
    }
  }

  /**
   * Adds custom event handler
   */
  onEvent(handler) {
    if (this.signalRClient) {
      this.signalRClient.onEventReceived(handler);
    }
    
    if (this.webhookServer) {
      this.webhookServer.onEventReceived(handler);
    }
  }

  /**
   * Gets configuration
   */
  getConfig() {
    return { ...this.config };
  }

  /**
   * Gets logger instance
   */
  getLogger() {
    return this.logger;
  }

  /**
   * Gets component instances for advanced usage
   */
  getComponents() {
    return {
      eventRepository: this.eventRepository,
      customRepository: this.customRepository,
      signalRClient: this.signalRClient,
      webhookServer: this.webhookServer,
      externalService: this.externalService,
      integrationService: this.integrationService,
      orchestrator: this.orchestrator
    };
  }

  /**
   * Sets up graceful shutdown handlers
   */
  _setupGracefulShutdown() {
    const shutdown = async (signal) => {
      this.logger.info(`Received ${signal}, shutting down gracefully`);
      
      try {
        await this.stop();
        process.exit(0);
      } catch (error) {
        this.logger.error('Error during shutdown', {
          error: error.message
        });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    
    process.on('uncaughtException', (error) => {
      this.logger.error('Uncaught exception', {
        error: error.message,
        stack: error.stack
      });
      
      shutdown('uncaughtException');
    });

    process.on('unhandledRejection', (reason, promise) => {
      this.logger.error('Unhandled promise rejection', {
        reason: reason instanceof Error ? reason.message : reason,
        stack: reason instanceof Error ? reason.stack : undefined
      });
      
      shutdown('unhandledRejection');
    });
  }
}

// Export main class and utilities
module.exports = {
  BaseAdapter,
  config,
  createLogger,
  
  // Export domain entities for custom implementations
  IntegrationEvent: require('./src/domain/entities/IntegrationEvent').IntegrationEvent,
  CustomRecord: require('./src/domain/entities/CustomRecord').CustomRecord,
  ProcessingResult: require('./src/domain/entities/ProcessingResult').ProcessingResult,
  
  // Export base external service for extension
  BaseExternalService: require('./src/infrastructure/external/BaseExternalService')
};