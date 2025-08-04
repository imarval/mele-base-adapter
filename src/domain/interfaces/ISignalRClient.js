/**
 * SignalR Client Interface
 * Defines the contract for SignalR communication
 */

class ISignalRClient {
  /**
   * Connects to the SignalR hub
   * @param {string} url - The SignalR hub URL
   * @param {Object} options - Connection options
   * @returns {Promise<boolean>} - Success status
   */
  async connect(url, options = {}) {
    throw new Error('Method connect must be implemented');
  }

  /**
   * Disconnects from the SignalR hub
   * @returns {Promise<void>}
   */
  async disconnect() {
    throw new Error('Method disconnect must be implemented');
  }

  /**
   * Checks if connected to the hub
   * @returns {boolean} - Connection status
   */
  isConnected() {
    throw new Error('Method isConnected must be implemented');
  }

  /**
   * Joins a tenant group
   * @param {string} subscriptionId - The subscription/tenant ID
   * @returns {Promise<boolean>} - Success status
   */
  async joinTenantGroup(subscriptionId) {
    throw new Error('Method joinTenantGroup must be implemented');
  }

  /**
   * Leaves a tenant group
   * @param {string} subscriptionId - The subscription/tenant ID
   * @returns {Promise<boolean>} - Success status
   */
  async leaveTenantGroup(subscriptionId) {
    throw new Error('Method leaveTenantGroup must be implemented');
  }

  /**
   * Sends a message to the hub
   * @param {string} methodName - The hub method name
   * @param {...any} args - Arguments to send
   * @returns {Promise<any>} - Response from hub
   */
  async invoke(methodName, ...args) {
    throw new Error('Method invoke must be implemented');
  }

  /**
   * Sends a message to the hub without waiting for response
   * @param {string} methodName - The hub method name
   * @param {...any} args - Arguments to send
   * @returns {Promise<void>}
   */
  async send(methodName, ...args) {
    throw new Error('Method send must be implemented');
  }

  /**
   * Registers a handler for a hub method
   * @param {string} methodName - The method name to listen for
   * @param {Function} handler - The handler function
   */
  on(methodName, handler) {
    throw new Error('Method on must be implemented');
  }

  /**
   * Unregisters a handler for a hub method
   * @param {string} methodName - The method name
   * @param {Function} handler - The handler function to remove
   */
  off(methodName, handler) {
    throw new Error('Method off must be implemented');
  }

  /**
   * Registers a handler for connection closed event
   * @param {Function} handler - The handler function
   */
  onClosed(handler) {
    throw new Error('Method onClosed must be implemented');
  }

  /**
   * Registers a handler for connection reconnecting event
   * @param {Function} handler - The handler function
   */
  onReconnecting(handler) {
    throw new Error('Method onReconnecting must be implemented');
  }

  /**
   * Registers a handler for connection reconnected event
   * @param {Function} handler - The handler function
   */
  onReconnected(handler) {
    throw new Error('Method onReconnected must be implemented');
  }

  /**
   * Starts the connection
   * @returns {Promise<void>}
   */
  async start() {
    throw new Error('Method start must be implemented');
  }

  /**
   * Stops the connection
   * @returns {Promise<void>}
   */
  async stop() {
    throw new Error('Method stop must be implemented');
  }

  /**
   * Gets connection state
   * @returns {string} - Connection state
   */
  getConnectionState() {
    throw new Error('Method getConnectionState must be implemented');
  }

  /**
   * Gets connection ID
   * @returns {string|null} - Connection ID or null if not connected
   */
  getConnectionId() {
    throw new Error('Method getConnectionId must be implemented');
  }

  /**
   * Sets up automatic reconnection
   * @param {Object} options - Reconnection options
   */
  setupAutoReconnect(options = {}) {
    throw new Error('Method setupAutoReconnect must be implemented');
  }

  /**
   * Registers event handler for integration events
   * @param {Function} handler - Handler function that receives IntegrationEvent
   */
  onEventReceived(handler) {
    throw new Error('Method onEventReceived must be implemented');
  }

  /**
   * Registers event handler for connection errors
   * @param {Function} handler - Handler function that receives error
   */
  onConnectionError(handler) {
    throw new Error('Method onConnectionError must be implemented');
  }

  /**
   * Gets connection statistics
   * @returns {Promise<Object>} - Statistics object with connection info
   */
  async getConnectionStats() {
    throw new Error('Method getConnectionStats must be implemented');
  }

  /**
   * Sets connection timeout
   * @param {number} timeoutMs - Timeout in milliseconds
   */
  setConnectionTimeout(timeoutMs) {
    throw new Error('Method setConnectionTimeout must be implemented');
  }

  /**
   * Sets keep alive interval
   * @param {number} intervalMs - Interval in milliseconds
   */
  setKeepAliveInterval(intervalMs) {
    throw new Error('Method setKeepAliveInterval must be implemented');
  }

  /**
   * Enables/disables logging
   * @param {boolean} enabled - Whether to enable logging
   * @param {string} level - Log level (error, warning, info, debug, trace)
   */
  setLogging(enabled, level = 'info') {
    throw new Error('Method setLogging must be implemented');
  }
}

module.exports = ISignalRClient;