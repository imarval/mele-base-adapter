/**
 * Webhook Server Interface
 * Defines the contract for webhook HTTP server
 */

class IWebhookServer {
  /**
   * Starts the webhook server
   * @param {number} port - Port to listen on
   * @param {string} host - Host to bind to
   * @returns {Promise<void>}
   */
  async start(port, host = '0.0.0.0') {
    throw new Error('Method start must be implemented');
  }

  /**
   * Stops the webhook server
   * @returns {Promise<void>}
   */
  async stop() {
    throw new Error('Method stop must be implemented');
  }

  /**
   * Checks if server is running
   * @returns {boolean} - Server status
   */
  isRunning() {
    throw new Error('Method isRunning must be implemented');
  }

  /**
   * Gets server information
   * @returns {Object} - Server info (host, port, status, etc.)
   */
  getServerInfo() {
    throw new Error('Method getServerInfo must be implemented');
  }

  /**
   * Registers a handler for incoming events
   * @param {Function} handler - Handler function that receives IntegrationEvent
   */
  onEventReceived(handler) {
    throw new Error('Method onEventReceived must be implemented');
  }

  /**
   * Registers a handler for server errors
   * @param {Function} handler - Handler function that receives error
   */
  onServerError(handler) {
    throw new Error('Method onServerError must be implemented');
  }

  /**
   * Sets up middleware for request processing
   * @param {Function} middleware - Express middleware function
   */
  addMiddleware(middleware) {
    throw new Error('Method addMiddleware must be implemented');
  }

  /**
   * Adds custom routes to the server
   * @param {string} path - Route path
   * @param {string} method - HTTP method (GET, POST, etc.)
   * @param {Function} handler - Route handler
   */
  addRoute(path, method, handler) {
    throw new Error('Method addRoute must be implemented');
  }

  /**
   * Sets webhook validation options
   * @param {Object} options - Validation options (secret, headers, etc.)
   */
  setValidationOptions(options) {
    throw new Error('Method setValidationOptions must be implemented');
  }

  /**
   * Validates incoming webhook request
   * @param {Object} req - Express request object
   * @returns {Promise<boolean>} - Validation result
   */
  async validateRequest(req) {
    throw new Error('Method validateRequest must be implemented');
  }

  /**
   * Gets webhook endpoint URL
   * @returns {string} - Full webhook URL
   */
  getWebhookUrl() {
    throw new Error('Method getWebhookUrl must be implemented');
  }

  /**
   * Gets health check endpoint URL
   * @returns {string} - Health check URL
   */
  getHealthCheckUrl() {
    throw new Error('Method getHealthCheckUrl must be implemented');
  }

  /**
   * Enables/disables request logging
   * @param {boolean} enabled - Whether to enable logging
   * @param {Object} options - Logging options
   */
  setRequestLogging(enabled, options = {}) {
    throw new Error('Method setRequestLogging must be implemented');
  }

  /**
   * Sets rate limiting options
   * @param {Object} options - Rate limiting configuration
   */
  setRateLimiting(options) {
    throw new Error('Method setRateLimiting must be implemented');
  }

  /**
   * Sets CORS options
   * @param {Object} options - CORS configuration
   */
  setCorsOptions(options) {
    throw new Error('Method setCorsOptions must be implemented');
  }

  /**
   * Gets server statistics
   * @returns {Promise<Object>} - Statistics object
   */
  async getServerStats() {
    throw new Error('Method getServerStats must be implemented');
  }

  /**
   * Gets recent requests log
   * @param {number} limit - Maximum number of requests to return
   * @returns {Promise<Array>} - Array of request logs
   */
  async getRecentRequests(limit = 100) {
    throw new Error('Method getRecentRequests must be implemented');
  }

  /**
   * Sets custom error handler
   * @param {Function} handler - Error handler function
   */
  setErrorHandler(handler) {
    throw new Error('Method setErrorHandler must be implemented');
  }

  /**
   * Sets request timeout
   * @param {number} timeoutMs - Timeout in milliseconds
   */
  setTimeout(timeoutMs) {
    throw new Error('Method setTimeout must be implemented');
  }

  /**
   * Sets maximum request body size
   * @param {string} size - Size limit (e.g., '10mb')
   */
  setBodyLimit(size) {
    throw new Error('Method setBodyLimit must be implemented');
  }

  /**
   * Enables/disables HTTPS
   * @param {boolean} enabled - Whether to enable HTTPS
   * @param {Object} options - SSL options (cert, key, etc.)
   */
  setHttpsOptions(enabled, options = {}) {
    throw new Error('Method setHttpsOptions must be implemented');
  }

  /**
   * Sets up webhook signature verification
   * @param {Object} options - Signature verification options
   */
  setSignatureVerification(options) {
    throw new Error('Method setSignatureVerification must be implemented');
  }

  /**
   * Performs health check
   * @returns {Promise<Object>} - Health status object
   */
  async healthCheck() {
    throw new Error('Method healthCheck must be implemented');
  }

  /**
   * Gracefully shuts down the server
   * @param {number} timeoutMs - Shutdown timeout in milliseconds
   * @returns {Promise<void>}
   */
  async gracefulShutdown(timeoutMs = 5000) {
    throw new Error('Method gracefulShutdown must be implemented');
  }
}

module.exports = IWebhookServer;