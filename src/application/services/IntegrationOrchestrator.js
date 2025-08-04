/**
 * Integration Orchestrator
 * Main service that coordinates all integration components
 */

const ProcessEventUseCase = require('../use-cases/ProcessEventUseCase');
const RetryFailedEventsUseCase = require('../use-cases/RetryFailedEventsUseCase');

class IntegrationOrchestrator {
  constructor({
    integrationService,
    eventRepository,
    customRepository,
    signalRClient,
    webhookServer,
    externalService,
    logger,
    config
  }) {
    this.integrationService = integrationService;
    this.eventRepository = eventRepository;
    this.customRepository = customRepository;
    this.signalRClient = signalRClient;
    this.webhookServer = webhookServer;
    this.externalService = externalService;
    this.logger = logger;
    this.config = config;

    // Use cases
    this.processEventUseCase = new ProcessEventUseCase(
      integrationService,
      eventRepository,
      customRepository,
      logger
    );

    this.retryFailedEventsUseCase = new RetryFailedEventsUseCase(
      integrationService,
      eventRepository,
      logger
    );

    // State
    this.isRunning = false;
    this.startTime = null;
    this.eventQueue = [];
    this.isProcessingQueue = false;
    this.statistics = {
      eventsReceived: 0,
      eventsProcessed: 0,
      eventsSuccessful: 0,
      eventsFailed: 0,
      eventsSkipped: 0,
      lastEventTime: null,
      totalProcessingTime: 0
    };

    // Intervals
    this.retryInterval = null;
    this.cleanupInterval = null;
    this.healthCheckInterval = null;
  }

  /**
   * Initializes all components
   */
  async initialize() {
    try {
      this.logger.info('Initializing Integration Orchestrator');

      // Initialize repositories
      await this.eventRepository.initialize();
      await this.customRepository.initialize();

      // Connect to external service if configured
      if (this.config.externalService?.enabled) {
        const connected = await this.externalService.connect(this.config.externalService);
        if (!connected) {
          this.logger.warn('Failed to connect to external service, continuing without it');
        }
      }

      this.logger.info('Integration Orchestrator initialized successfully');
      return true;

    } catch (error) {
      this.logger.error('Failed to initialize Integration Orchestrator', {
        error: error.message,
        stack: error.stack
      });
      return false;
    }
  }

  /**
   * Starts the orchestrator
   */
  async start() {
    try {
      if (this.isRunning) {
        this.logger.warn('Integration Orchestrator is already running');
        return;
      }

      this.logger.info('Starting Integration Orchestrator');
      this.isRunning = true;
      this.startTime = new Date();

      // Start SignalR client if configured
      if (this.config.signalR?.enabled) {
        await this._startSignalRClient();
      }

      // Start webhook server if configured
      if (this.config.webhook?.enabled) {
        await this._startWebhookServer();
      }

      // Start background tasks
      this._startBackgroundTasks();

      // Start event queue processing
      this._startEventQueueProcessing();

      // Process any pending events from previous runs
      this._processPendingEvents();

      this.logger.info('Integration Orchestrator started successfully');

    } catch (error) {
      this.logger.error('Failed to start Integration Orchestrator', {
        error: error.message,
        stack: error.stack
      });
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Stops the orchestrator
   */
  async stop() {
    try {
      if (!this.isRunning) {
        this.logger.warn('Integration Orchestrator is not running');
        return;
      }

      this.logger.info('Stopping Integration Orchestrator');
      this.isRunning = false;

      // Clear intervals
      if (this.retryInterval) {
        clearInterval(this.retryInterval);
        this.retryInterval = null;
      }

      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
        this.cleanupInterval = null;
      }

      if (this.healthCheckInterval) {
        clearInterval(this.healthCheckInterval);
        this.healthCheckInterval = null;
      }

      // Stop SignalR client
      if (this.signalRClient && this.signalRClient.isConnected()) {
        await this.signalRClient.disconnect();
      }

      // Stop webhook server
      if (this.webhookServer && this.webhookServer.isRunning()) {
        await this.webhookServer.stop();
      }

      // Disconnect from external service
      if (this.externalService && this.externalService.isConnected()) {
        await this.externalService.disconnect();
      }

      // Close repositories
      await this.eventRepository.close();
      await this.customRepository.close();

      this.logger.info('Integration Orchestrator stopped successfully');

    } catch (error) {
      this.logger.error('Error stopping Integration Orchestrator', {
        error: error.message
      });
    }
  }

  /**
   * Processes an integration event
   */
  async processEvent(event) {
    try {
      this.statistics.eventsReceived++;
      this.statistics.lastEventTime = new Date();

      // Add to queue for processing
      this.eventQueue.push({
        event,
        receivedAt: new Date()
      });

      this.logger.debug('Event added to processing queue', {
        eventId: event.eventId,
        queueSize: this.eventQueue.length
      });

      return {
        success: true,
        eventId: event.eventId,
        message: 'Event queued for processing'
      };

    } catch (error) {
      this.logger.error('Error queuing event for processing', {
        eventId: event?.eventId,
        error: error.message
      });

      return {
        success: false,
        eventId: event?.eventId,
        message: `Failed to queue event: ${error.message}`
      };
    }
  }

  /**
   * Gets orchestrator status
   */
  async getStatus() {
    const status = {
      isRunning: this.isRunning,
      startTime: this.startTime?.toISOString(),
      uptime: this.startTime ? Date.now() - this.startTime.getTime() : 0,
      statistics: { ...this.statistics },
      queueSize: this.eventQueue.length,
      isProcessingQueue: this.isProcessingQueue,
      components: {
        signalR: {
          enabled: this.config.signalR?.enabled || false,
          connected: this.signalRClient ? this.signalRClient.isConnected() : false
        },
        webhook: {
          enabled: this.config.webhook?.enabled || false,
          running: this.webhookServer ? this.webhookServer.isRunning() : false
        },
        externalService: {
          enabled: this.config.externalService?.enabled || false,
          connected: this.externalService ? this.externalService.isConnected() : false
        }
      }
    };

    // Add component details if available
    if (this.signalRClient && this.signalRClient.isConnected()) {
      status.components.signalR.details = await this.signalRClient.getConnectionStats();
    }

    if (this.webhookServer && this.webhookServer.isRunning()) {
      status.components.webhook.details = await this.webhookServer.getServerStats();
    }

    if (this.externalService && this.externalService.isConnected()) {
      status.components.externalService.details = await this.externalService.getServiceMetrics();
    }

    return status;
  }

  /**
   * Gets health status
   */
  async getHealth() {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      orchestrator: {
        running: this.isRunning,
        uptime: this.startTime ? Date.now() - this.startTime.getTime() : 0
      },
      components: {}
    };

    // Check integration service health
    try {
      health.components.integrationService = await this.integrationService.healthCheck();
    } catch (error) {
      health.components.integrationService = {
        status: 'unhealthy',
        error: error.message
      };
      health.status = 'unhealthy';
    }

    // Check external service health
    if (this.externalService && this.externalService.isConnected()) {
      try {
        health.components.externalService = await this.externalService.getServiceHealth();
        if (health.components.externalService.status !== 'healthy') {
          health.status = 'degraded';
        }
      } catch (error) {
        health.components.externalService = {
          status: 'unhealthy',
          error: error.message
        };
        health.status = 'degraded';
      }
    }

    return health;
  }

  /**
   * Manually triggers retry of failed events
   */
  async retryFailedEvents(options = {}) {
    return await this.retryFailedEventsUseCase.execute(options);
  }

  /**
   * Gets processing statistics
   */
  async getStatistics(fromDate, toDate) {
    try {
      return await this.integrationService.getProcessingStatistics(fromDate, toDate);
    } catch (error) {
      this.logger.error('Error getting statistics', {
        error: error.message
      });
      return {
        error: error.message
      };
    }
  }

  /**
   * Starts SignalR client
   */
  async _startSignalRClient() {
    try {
      const signalRConfig = this.config.signalR;
      
      // Set up event handlers
      this.signalRClient.onEventReceived((event) => {
        this.processEvent(event);
      });

      this.signalRClient.onConnectionError((error) => {
        this.logger.error('SignalR connection error', {
          error: error.message
        });
      });

      // Connect
      const connected = await this.signalRClient.connect(signalRConfig.url, {
        timeout: signalRConfig.timeout,
        keepAliveInterval: signalRConfig.keepAliveInterval,
        logLevel: signalRConfig.logLevel
      });

      if (!connected) {
        throw new Error('Failed to connect to SignalR hub');
      }

      // Join tenant group if specified
      if (signalRConfig.subscriptionId) {
        await this.signalRClient.joinTenantGroup(signalRConfig.subscriptionId);
      }

      this.logger.info('SignalR client started successfully');

    } catch (error) {
      this.logger.error('Failed to start SignalR client', {
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Starts webhook server
   */
  async _startWebhookServer() {
    try {
      const webhookConfig = this.config.webhook;

      // Set up event handlers
      this.webhookServer.onEventReceived((event) => {
        this.processEvent(event);
      });

      this.webhookServer.onServerError((error) => {
        this.logger.error('Webhook server error', {
          error: error.message
        });
      });

      // Configure validation if specified
      if (webhookConfig.secret) {
        this.webhookServer.setValidationOptions({
          secret: webhookConfig.secret,
          headerName: webhookConfig.signatureHeader || 'x-webhook-signature'
        });
      }

      // Start server
      await this.webhookServer.start(webhookConfig.port, webhookConfig.host);

      this.logger.info('Webhook server started successfully', {
        url: this.webhookServer.getWebhookUrl()
      });

    } catch (error) {
      this.logger.error('Failed to start webhook server', {
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Starts background tasks
   */
  _startBackgroundTasks() {
    // Auto-retry failed events
    if (this.config.autoRetry?.enabled) {
      const intervalMs = (this.config.autoRetry.intervalMinutes || 30) * 60 * 1000;
      
      this.retryInterval = setInterval(async () => {
        try {
          this.logger.debug('Running scheduled retry of failed events');
          await this.retryFailedEventsUseCase.execute({
            maxRetries: this.config.autoRetry.maxRetries || 3,
            batchSize: this.config.autoRetry.batchSize || 50
          });
        } catch (error) {
          this.logger.error('Error in scheduled retry', {
            error: error.message
          });
        }
      }, intervalMs);

      this.logger.info('Auto-retry scheduled', {
        intervalMinutes: this.config.autoRetry.intervalMinutes || 30
      });
    }

    // Cleanup old events
    if (this.config.cleanup?.enabled) {
      const intervalMs = (this.config.cleanup.intervalHours || 24) * 60 * 60 * 1000;
      
      this.cleanupInterval = setInterval(async () => {
        try {
          this.logger.debug('Running scheduled cleanup of old events');
          const olderThan = new Date(Date.now() - (this.config.cleanup.retentionDays || 30) * 24 * 60 * 60 * 1000);
          const deletedCount = await this.eventRepository.deleteOldEvents(olderThan, ['completed']);
          
          this.logger.info('Cleanup completed', {
            deletedEvents: deletedCount
          });
        } catch (error) {
          this.logger.error('Error in scheduled cleanup', {
            error: error.message
          });
        }
      }, intervalMs);

      this.logger.info('Cleanup scheduled', {
        intervalHours: this.config.cleanup.intervalHours || 24,
        retentionDays: this.config.cleanup.retentionDays || 30
      });
    }

    // Health check logging
    if (this.config.healthCheck?.enabled) {
      const intervalMs = (this.config.healthCheck.intervalMinutes || 5) * 60 * 1000;
      
      this.healthCheckInterval = setInterval(async () => {
        try {
          const health = await this.getHealth();
          if (health.status !== 'healthy') {
            this.logger.warn('Health check warning', { health });
          } else {
            this.logger.debug('Health check passed');
          }
        } catch (error) {
          this.logger.error('Error in health check', {
            error: error.message
          });
        }
      }, intervalMs);
    }
  }

  /**
   * Starts event queue processing
   */
  _startEventQueueProcessing() {
    const processQueue = async () => {
      if (!this.isRunning || this.isProcessingQueue || this.eventQueue.length === 0) {
        return;
      }

      this.isProcessingQueue = true;

      try {
        const batchSize = this.config.processing?.batchSize || 10;
        const batch = this.eventQueue.splice(0, batchSize);

        if (batch.length > 0) {
          this.logger.debug('Processing event batch', {
            batchSize: batch.length,
            remainingInQueue: this.eventQueue.length
          });

          await Promise.all(batch.map(async ({ event, receivedAt }) => {
            const startTime = Date.now();
            
            try {
              const result = await this.processEventUseCase.execute(event);
              const processingTime = Date.now() - startTime;

              this.statistics.eventsProcessed++;
              this.statistics.totalProcessingTime += processingTime;

              if (result.success && !result.skipped) {
                this.statistics.eventsSuccessful++;
              } else if (result.skipped) {
                this.statistics.eventsSkipped++;
              } else {
                this.statistics.eventsFailed++;
              }

            } catch (error) {
              this.statistics.eventsProcessed++;
              this.statistics.eventsFailed++;
              
              this.logger.error('Error processing event in queue', {
                eventId: event.eventId,
                error: error.message
              });
            }
          }));
        }

      } catch (error) {
        this.logger.error('Error processing event queue', {
          error: error.message
        });
      } finally {
        this.isProcessingQueue = false;
      }
    };

    // Process queue every second
    setInterval(processQueue, 1000);
  }

  /**
   * Processes pending events from previous runs
   */
  async _processPendingEvents() {
    try {
      if (!this.config.processing?.processPendingOnStartup) {
        return;
      }

      const pendingEvents = await this.eventRepository.getPendingEvents(100);
      
      if (pendingEvents.length > 0) {
        this.logger.info('Found pending events from previous runs', {
          count: pendingEvents.length
        });

        // Add to queue for processing
        pendingEvents.forEach(event => {
          this.eventQueue.push({
            event,
            receivedAt: event.createdAt
          });
        });
      }

    } catch (error) {
      this.logger.error('Error processing pending events', {
        error: error.message
      });
    }
  }
}

module.exports = IntegrationOrchestrator;