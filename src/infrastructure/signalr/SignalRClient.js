/**
 * SignalR Client Implementation
 * Implements SignalR communication with IntegrationBridge hub
 */

const signalR = require('@microsoft/signalr');
const ISignalRClient = require('../../domain/interfaces/ISignalRClient');
const { IntegrationEvent } = require('../../domain/entities/IntegrationEvent');

class SignalRClient extends ISignalRClient {
  constructor(logger) {
    super();
    this.logger = logger;
    this.connection = null;
    this.connectionState = 'Disconnected';
    this.eventHandlers = [];
    this.errorHandlers = [];
    this.connectionOptions = {};
    this.isAutoReconnectEnabled = true;
    this.currentSubscriptionId = null;
  }

  /**
   * Connects to the SignalR hub
   */
  async connect(url, options = {}) {
    try {
      this.connectionOptions = {
        timeout: options.timeout || 30000,
        keepAliveInterval: options.keepAliveInterval || 15000,
        serverTimeoutInMilliseconds: options.serverTimeout || 30000,
        ...options
      };

      // Create connection
      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(url, {
          headers: options.headers || {},
          accessTokenFactory: options.accessTokenFactory,
          withCredentials: options.withCredentials || false
        })
        .withAutomaticReconnect(this.isAutoReconnectEnabled ? {
          nextRetryDelayInMilliseconds: retryContext => {
            if (retryContext.previousRetryCount === 0) return 0;
            return Math.min(1000 * Math.pow(2, retryContext.previousRetryCount - 1), 30000);
          }
        } : null)
        .configureLogging(this._getSignalRLogLevel(options.logLevel))
        .build();

      // Set up event handlers
      this._setupConnectionHandlers();
      this._setupEventHandlers();

      // Start connection
      await this.connection.start();
      
      this.connectionState = this.connection.state;
      
      this.logger.info('SignalR connection established', {
        url,
        connectionId: this.connection.connectionId,
        state: this.connectionState
      });

      return true;

    } catch (error) {
      this.logger.error('Failed to connect to SignalR hub', {
        url,
        error: error.message,
        stack: error.stack
      });
      
      this._notifyErrorHandlers(error);
      return false;
    }
  }

  /**
   * Disconnects from the SignalR hub
   */
  async disconnect() {
    try {
      if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
        // Leave current group if joined
        if (this.currentSubscriptionId) {
          await this.leaveTenantGroup(this.currentSubscriptionId);
        }

        await this.connection.stop();
        
        this.logger.info('SignalR connection closed');
      }
      
      this.connection = null;
      this.connectionState = 'Disconnected';
      this.currentSubscriptionId = null;
      
    } catch (error) {
      this.logger.error('Error disconnecting from SignalR hub', {
        error: error.message
      });
    }
  }

  /**
   * Checks if connected to the hub
   */
  isConnected() {
    return this.connection && this.connection.state === signalR.HubConnectionState.Connected;
  }

  /**
   * Joins a tenant group
   */
  async joinTenantGroup(subscriptionId) {
    try {
      if (!this.isConnected()) {
        throw new Error('Not connected to SignalR hub');
      }

      await this.connection.invoke('JoinTenantGroup', subscriptionId);
      this.currentSubscriptionId = subscriptionId;
      
      this.logger.info('Joined tenant group', { subscriptionId });
      return true;

    } catch (error) {
      this.logger.error('Failed to join tenant group', {
        subscriptionId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Leaves a tenant group
   */
  async leaveTenantGroup(subscriptionId) {
    try {
      if (!this.isConnected()) {
        return true; // Already disconnected
      }

      await this.connection.invoke('LeaveTenantGroup', subscriptionId);
      
      if (this.currentSubscriptionId === subscriptionId) {
        this.currentSubscriptionId = null;
      }
      
      this.logger.info('Left tenant group', { subscriptionId });
      return true;

    } catch (error) {
      this.logger.error('Failed to leave tenant group', {
        subscriptionId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Sends a message to the hub
   */
  async invoke(methodName, ...args) {
    if (!this.isConnected()) {
      throw new Error('Not connected to SignalR hub');
    }

    try {
      const result = await this.connection.invoke(methodName, ...args);
      
      this.logger.debug('SignalR method invoked', {
        methodName,
        argsCount: args.length
      });
      
      return result;
    } catch (error) {
      this.logger.error('SignalR invoke failed', {
        methodName,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Sends a message to the hub without waiting for response
   */
  async send(methodName, ...args) {
    if (!this.isConnected()) {
      throw new Error('Not connected to SignalR hub');
    }

    try {
      await this.connection.send(methodName, ...args);
      
      this.logger.debug('SignalR message sent', {
        methodName,
        argsCount: args.length
      });
      
    } catch (error) {
      this.logger.error('SignalR send failed', {
        methodName,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Registers a handler for a hub method
   */
  on(methodName, handler) {
    if (this.connection) {
      this.connection.on(methodName, handler);
    }
  }

  /**
   * Unregisters a handler for a hub method
   */
  off(methodName, handler) {
    if (this.connection) {
      this.connection.off(methodName, handler);
    }
  }

  /**
   * Registers a handler for connection closed event
   */
  onClosed(handler) {
    if (this.connection) {
      this.connection.onclose(handler);
    }
  }

  /**
   * Registers a handler for connection reconnecting event
   */
  onReconnecting(handler) {
    if (this.connection) {
      this.connection.onreconnecting(handler);
    }
  }

  /**
   * Registers a handler for connection reconnected event
   */
  onReconnected(handler) {
    if (this.connection) {
      this.connection.onreconnected(handler);
    }
  }

  /**
   * Starts the connection
   */
  async start() {
    if (this.connection) {
      await this.connection.start();
      this.connectionState = this.connection.state;
    }
  }

  /**
   * Stops the connection
   */
  async stop() {
    if (this.connection) {
      await this.connection.stop();
      this.connectionState = this.connection.state;
    }
  }

  /**
   * Gets connection state
   */
  getConnectionState() {
    return this.connection ? this.connection.state : 'Disconnected';
  }

  /**
   * Gets connection ID
   */
  getConnectionId() {
    return this.connection?.connectionId || null;
  }

  /**
   * Sets up automatic reconnection
   */
  setupAutoReconnect(options = {}) {
    this.isAutoReconnectEnabled = options.enabled !== false;
    
    if (this.connection) {
      // Reconnection is set up during connection creation
      this.logger.info('Auto-reconnect configured', {
        enabled: this.isAutoReconnectEnabled
      });
    }
  }

  /**
   * Registers event handler for integration events
   */
  onEventReceived(handler) {
    this.eventHandlers.push(handler);
  }

  /**
   * Registers event handler for connection errors
   */
  onConnectionError(handler) {
    this.errorHandlers.push(handler);
  }

  /**
   * Gets connection statistics
   */
  async getConnectionStats() {
    return {
      connectionId: this.getConnectionId(),
      state: this.getConnectionState(),
      isConnected: this.isConnected(),
      currentSubscription: this.currentSubscriptionId,
      autoReconnectEnabled: this.isAutoReconnectEnabled,
      eventHandlers: this.eventHandlers.length,
      errorHandlers: this.errorHandlers.length
    };
  }

  /**
   * Sets connection timeout
   */
  setConnectionTimeout(timeoutMs) {
    this.connectionOptions.timeout = timeoutMs;
  }

  /**
   * Sets keep alive interval
   */
  setKeepAliveInterval(intervalMs) {
    this.connectionOptions.keepAliveInterval = intervalMs;
  }

  /**
   * Enables/disables logging
   */
  setLogging(enabled, level = 'info') {
    this.connectionOptions.logging = enabled;
    this.connectionOptions.logLevel = level;
  }

  /**
   * Sets up connection event handlers
   */
  _setupConnectionHandlers() {
    this.connection.onclose((error) => {
      this.connectionState = this.connection.state;
      
      if (error) {
        this.logger.error('SignalR connection closed with error', {
          error: error.message
        });
        this._notifyErrorHandlers(error);
      } else {
        this.logger.info('SignalR connection closed');
      }
    });

    this.connection.onreconnecting((error) => {
      this.connectionState = this.connection.state;
      
      this.logger.warn('SignalR connection reconnecting', {
        error: error?.message
      });
    });

    this.connection.onreconnected((connectionId) => {
      this.connectionState = this.connection.state;
      
      this.logger.info('SignalR connection reconnected', {
        connectionId
      });

      // Rejoin tenant group if we were in one
      if (this.currentSubscriptionId) {
        this.joinTenantGroup(this.currentSubscriptionId)
          .catch(error => {
            this.logger.error('Failed to rejoin tenant group after reconnection', {
              subscriptionId: this.currentSubscriptionId,
              error: error.message
            });
          });
      }
    });
  }

  /**
   * Sets up event handlers for integration events
   */
  _setupEventHandlers() {
    // Listen for EventReceived method from hub
    this.connection.on('EventReceived', (eventData) => {
      try {
        this.logger.debug('Received SignalR event', {
          eventData: JSON.stringify(eventData)
        });

        // Convert to IntegrationEvent
        const integrationEvent = IntegrationEvent.fromIntegrationBridgeDto(eventData);
        
        // Notify all event handlers
        this.eventHandlers.forEach(handler => {
          try {
            handler(integrationEvent);
          } catch (error) {
            this.logger.error('Error in event handler', {
              eventId: integrationEvent.eventId,
              error: error.message
            });
          }
        });

      } catch (error) {
        this.logger.error('Error processing received event', {
          error: error.message,
          eventData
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
   * Gets SignalR log level from string
   */
  _getSignalRLogLevel(level) {
    switch (level?.toLowerCase()) {
      case 'trace':
        return signalR.LogLevel.Trace;
      case 'debug':
        return signalR.LogLevel.Debug;
      case 'info':
        return signalR.LogLevel.Information;
      case 'warn':
      case 'warning':
        return signalR.LogLevel.Warning;
      case 'error':
        return signalR.LogLevel.Error;
      case 'critical':
        return signalR.LogLevel.Critical;
      case 'none':
        return signalR.LogLevel.None;
      default:
        return signalR.LogLevel.Information;
    }
  }
}

module.exports = SignalRClient;