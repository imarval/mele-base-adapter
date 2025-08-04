/**
 * Webhook Server Implementation
 * Express-based HTTP server for receiving integration events
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');

const IWebhookServer = require('../../domain/interfaces/IWebhookServer');
const { IntegrationEvent } = require('../../domain/entities/IntegrationEvent');

class WebhookServer extends IWebhookServer {
  constructor(logger) {
    super();
    this.logger = logger;
    this.app = express();
    this.server = null;
    this.isServerRunning = false;
    this.eventHandlers = [];
    this.errorHandlers = [];
    this.requestLogs = [];
    this.serverStats = {
      startTime: null,
      requestCount: 0,
      eventCount: 0,
      errorCount: 0,
      lastRequestTime: null
    };
    this.config = {
      host: '0.0.0.0',
      port: 3000,
      timeout: 30000,
      bodyLimit: '10mb',
      enableLogging: true,
      enableCors: true,
      enableHelmet: true,
      enableCompression: true,
      rateLimit: {
        enabled: true,
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 100 // limit each IP to 100 requests per windowMs
      }
    };

    this._setupMiddleware();
    this._setupRoutes();
  }

  /**
   * Starts the webhook server
   */
  async start(port, host = '0.0.0.0') {
    return new Promise((resolve, reject) => {
      try {
        this.config.port = port;
        this.config.host = host;

        this.server = this.app.listen(port, host, () => {
          this.isServerRunning = true;
          this.serverStats.startTime = new Date();
          
          this.logger.info('Webhook server started', {
            host,
            port,
            webhookUrl: this.getWebhookUrl(),
            healthCheckUrl: this.getHealthCheckUrl()
          });
          
          resolve();
        });

        this.server.on('error', (error) => {
          this.logger.error('Server error', { error: error.message });
          this._notifyErrorHandlers(error);
          reject(error);
        });

        // Set server timeout
        this.server.timeout = this.config.timeout;

      } catch (error) {
        this.logger.error('Failed to start webhook server', {
          error: error.message
        });
        reject(error);
      }
    });
  }

  /**
   * Stops the webhook server
   */
  async stop() {
    return new Promise((resolve) => {
      if (this.server && this.isServerRunning) {
        this.server.close(() => {
          this.isServerRunning = false;
          this.server = null;
          
          this.logger.info('Webhook server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Checks if server is running
   */
  isRunning() {
    return this.isServerRunning;
  }

  /**
   * Gets server information
   */
  getServerInfo() {
    return {
      isRunning: this.isServerRunning,
      host: this.config.host,
      port: this.config.port,
      webhookUrl: this.getWebhookUrl(),
      healthCheckUrl: this.getHealthCheckUrl(),
      startTime: this.serverStats.startTime,
      uptime: this.serverStats.startTime 
        ? Date.now() - this.serverStats.startTime.getTime()
        : 0
    };
  }

  /**
   * Registers a handler for incoming events
   */
  onEventReceived(handler) {
    this.eventHandlers.push(handler);
  }

  /**
   * Registers a handler for server errors
   */
  onServerError(handler) {
    this.errorHandlers.push(handler);
  }

  /**
   * Sets up middleware for request processing
   */
  addMiddleware(middleware) {
    this.app.use(middleware);
  }

  /**
   * Adds custom routes to the server
   */
  addRoute(path, method, handler) {
    const methodLower = method.toLowerCase();
    if (this.app[methodLower]) {
      this.app[methodLower](path, handler);
    } else {
      throw new Error(`Unsupported HTTP method: ${method}`);
    }
  }

  /**
   * Sets webhook validation options
   */
  setValidationOptions(options) {
    this.config.validation = {
      secret: options.secret,
      headerName: options.headerName || 'x-webhook-signature',
      algorithm: options.algorithm || 'sha256',
      encoding: options.encoding || 'hex',
      enabled: !!options.secret
    };
  }

  /**
   * Validates incoming webhook request
   */
  async validateRequest(req) {
    if (!this.config.validation?.enabled) {
      return true;
    }

    try {
      const signature = req.headers[this.config.validation.headerName];
      if (!signature) {
        return false;
      }

      const body = JSON.stringify(req.body);
      const expectedSignature = crypto
        .createHmac(this.config.validation.algorithm, this.config.validation.secret)
        .update(body)
        .digest(this.config.validation.encoding);

      const expectedWithPrefix = `${this.config.validation.algorithm}=${expectedSignature}`;
      
      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedWithPrefix)
      );

    } catch (error) {
      this.logger.error('Error validating webhook signature', {
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets webhook endpoint URL
   */
  getWebhookUrl() {
    if (!this.isServerRunning) return null;
    return `http://${this.config.host}:${this.config.port}/webhook/events`;
  }

  /**
   * Gets health check endpoint URL
   */
  getHealthCheckUrl() {
    if (!this.isServerRunning) return null;
    return `http://${this.config.host}:${this.config.port}/health`;
  }

  /**
   * Enables/disables request logging
   */
  setRequestLogging(enabled, options = {}) {
    this.config.enableLogging = enabled;
    this.config.loggingOptions = options;
  }

  /**
   * Sets rate limiting options
   */
  setRateLimiting(options) {
    this.config.rateLimit = { ...this.config.rateLimit, ...options };
  }

  /**
   * Sets CORS options
   */
  setCorsOptions(options) {
    this.config.corsOptions = options;
  }

  /**
   * Gets server statistics
   */
  async getServerStats() {
    return {
      ...this.serverStats,
      uptime: this.serverStats.startTime 
        ? Date.now() - this.serverStats.startTime.getTime()
        : 0,
      averageResponseTime: this._calculateAverageResponseTime(),
      memoryUsage: process.memoryUsage(),
      eventHandlers: this.eventHandlers.length,
      errorHandlers: this.errorHandlers.length
    };
  }

  /**
   * Gets recent requests log
   */
  async getRecentRequests(limit = 100) {
    return this.requestLogs.slice(-limit);
  }

  /**
   * Sets custom error handler
   */
  setErrorHandler(handler) {
    this.app.use((error, req, res, next) => {
      handler(error, req, res, next);
    });
  }

  /**
   * Sets request timeout
   */
  setTimeout(timeoutMs) {
    this.config.timeout = timeoutMs;
    if (this.server) {
      this.server.timeout = timeoutMs;
    }
  }

  /**
   * Sets maximum request body size
   */
  setBodyLimit(size) {
    this.config.bodyLimit = size;
  }

  /**
   * Enables/disables HTTPS
   */
  setHttpsOptions(enabled, options = {}) {
    this.config.https = {
      enabled,
      ...options
    };
  }

  /**
   * Sets up webhook signature verification
   */
  setSignatureVerification(options) {
    this.setValidationOptions(options);
  }

  /**
   * Performs health check
   */
  async healthCheck() {
    return {
      status: this.isServerRunning ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: this.serverStats.startTime 
        ? Date.now() - this.serverStats.startTime.getTime()
        : 0,
      requests: this.serverStats.requestCount,
      events: this.serverStats.eventCount,
      errors: this.serverStats.errorCount,
      memory: process.memoryUsage(),
      server: this.getServerInfo()
    };
  }

  /**
   * Gracefully shuts down the server
   */
  async gracefulShutdown(timeoutMs = 5000) {
    return new Promise((resolve) => {
      if (!this.server) {
        resolve();
        return;
      }

      const timeout = setTimeout(() => {
        this.logger.warn('Forcefully closing server due to timeout');
        this.server.close();
        resolve();
      }, timeoutMs);

      this.server.close(() => {
        clearTimeout(timeout);
        this.isServerRunning = false;
        this.server = null;
        this.logger.info('Server gracefully shut down');
        resolve();
      });
    });
  }

  /**
   * Sets up Express middleware
   */
  _setupMiddleware() {
    // Request logging
    this.app.use((req, res, next) => {
      const startTime = Date.now();
      
      if (this.config.enableLogging) {
        this.logger.debug('Incoming request', {
          method: req.method,
          url: req.url,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });
      }

      res.on('finish', () => {
        const duration = Date.now() - startTime;
        this.serverStats.requestCount++;
        this.serverStats.lastRequestTime = new Date();

        // Store request log
        this.requestLogs.push({
          timestamp: new Date(),
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          duration,
          ip: req.ip
        });

        // Keep only last 1000 requests
        if (this.requestLogs.length > 1000) {
          this.requestLogs = this.requestLogs.slice(-1000);
        }
      });

      next();
    });

    // Security middleware
    if (this.config.enableHelmet) {
      this.app.use(helmet());
    }

    // CORS
    if (this.config.enableCors) {
      this.app.use(cors(this.config.corsOptions));
    }

    // Compression
    if (this.config.enableCompression) {
      this.app.use(compression());
    }

    // Rate limiting
    if (this.config.rateLimit.enabled) {
      this.app.use(rateLimit({
        windowMs: this.config.rateLimit.windowMs,
        max: this.config.rateLimit.max,
        message: 'Too many requests from this IP',
        standardHeaders: true,
        legacyHeaders: false
      }));
    }

    // Body parsing
    this.app.use(express.json({ 
      limit: this.config.bodyLimit,
      verify: (req, res, buf) => {
        req.rawBody = buf;
      }
    }));
    this.app.use(express.urlencoded({ extended: true, limit: this.config.bodyLimit }));
  }

  /**
   * Sets up Express routes
   */
  _setupRoutes() {
    // Main webhook endpoint
    this.app.post('/webhook/events', 
      this._validateEventPayload(),
      async (req, res) => {
        try {
          // Validate request signature if enabled
          const isValid = await this.validateRequest(req);
          if (!isValid) {
            this.serverStats.errorCount++;
            return res.status(401).json({
              success: false,
              error: 'Invalid signature'
            });
          }

          // Convert to IntegrationEvent
          const integrationEvent = IntegrationEvent.fromIntegrationBridgeDto(req.body);
          
          // Validate event
          const validation = integrationEvent.validate();
          if (!validation.isValid) {
            this.serverStats.errorCount++;
            return res.status(400).json({
              success: false,
              error: 'Invalid event data',
              details: validation.errors
            });
          }

          this.serverStats.eventCount++;
          
          this.logger.info('Received webhook event', {
            eventId: integrationEvent.eventId,
            eventType: integrationEvent.eventType,
            entityType: integrationEvent.entityType,
            tenantId: integrationEvent.getTenantId()
          });

          // Notify event handlers
          this._notifyEventHandlers(integrationEvent);

          res.json({
            success: true,
            eventId: integrationEvent.eventId,
            message: 'Event received successfully'
          });

        } catch (error) {
          this.serverStats.errorCount++;
          
          this.logger.error('Error processing webhook event', {
            error: error.message,
            stack: error.stack,
            body: req.body
          });

          res.status(500).json({
            success: false,
            error: 'Internal server error'
          });
        }
      }
    );

    // Health check endpoint
    this.app.get('/health', async (req, res) => {
      const health = await this.healthCheck();
      res.json(health);
    });

    // Status endpoint
    this.app.get('/status', async (req, res) => {
      const stats = await this.getServerStats();
      res.json(stats);
    });

    // Test endpoint
    this.app.post('/webhook/test', (req, res) => {
      res.json({
        success: true,
        message: 'Webhook server is working correctly',
        timestamp: new Date().toISOString(),
        body: req.body
      });
    });

    // Catch-all error handler
    this.app.use((error, req, res, next) => {
      this.serverStats.errorCount++;
      
      this.logger.error('Express error handler', {
        error: error.message,
        stack: error.stack,
        url: req.url,
        method: req.method
      });

      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    });

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Endpoint not found'
      });
    });
  }

  /**
   * Validates event payload structure
   */
  _validateEventPayload() {
    return [
      body('eventType').notEmpty().withMessage('eventType is required'),
      body('entityType').notEmpty().withMessage('entityType is required'),
      body('eventId').notEmpty().withMessage('eventId is required'),
      body('timeStamp').notEmpty().withMessage('timeStamp is required'),
      
      (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({
            success: false,
            error: 'Validation failed',
            details: errors.array()
          });
        }
        next();
      }
    ];
  }

  /**
   * Notifies event handlers
   */
  _notifyEventHandlers(event) {
    this.eventHandlers.forEach(handler => {
      try {
        handler(event);
      } catch (error) {
        this.logger.error('Error in event handler', {
          eventId: event.eventId,
          error: error.message
        });
      }
    });
  }

  /**
   * Notifies error handlers
   */
  _notifyErrorHandlers(error) {
    this.errorHandlers.forEach(handler => {
      try {
        handler(error);
      } catch (handlerError) {
        this.logger.error('Error in error handler', {
          error: handlerError.message
        });
      }
    });
  }

  /**
   * Calculates average response time
   */
  _calculateAverageResponseTime() {
    if (this.requestLogs.length === 0) return 0;
    
    const totalTime = this.requestLogs.reduce((sum, log) => sum + log.duration, 0);
    return Math.round(totalTime / this.requestLogs.length);
  }
}

module.exports = WebhookServer;