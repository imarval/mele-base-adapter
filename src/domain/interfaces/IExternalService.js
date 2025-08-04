/**
 * External Service Interface
 * Defines the contract for integrating with external custom applications
 */

class IExternalService {
  /**
   * Connects to the external service
   * @param {Object} config - Connection configuration
   * @returns {Promise<boolean>} - Success status
   */
  async connect(config) {
    throw new Error('Method connect must be implemented');
  }

  /**
   * Disconnects from the external service
   * @returns {Promise<void>}
   */
  async disconnect() {
    throw new Error('Method disconnect must be implemented');
  }

  /**
   * Checks if connected to the external service
   * @returns {boolean} - Connection status
   */
  isConnected() {
    throw new Error('Method isConnected must be implemented');
  }

  /**
   * Tests the connection to the external service
   * @returns {Promise<Object>} - Test result with status and details
   */
  async testConnection() {
    throw new Error('Method testConnection must be implemented');
  }

  /**
   * Creates a record in the external service
   * @param {string} entityType - Type of entity to create
   * @param {Object} data - Record data
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} - Created record with external ID
   */
  async createRecord(entityType, data, options = {}) {
    throw new Error('Method createRecord must be implemented');
  }

  /**
   * Updates a record in the external service
   * @param {string} entityType - Type of entity to update
   * @param {string} externalId - External record ID
   * @param {Object} data - Updated record data
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} - Updated record
   */
  async updateRecord(entityType, externalId, data, options = {}) {
    throw new Error('Method updateRecord must be implemented');
  }

  /**
   * Deletes a record in the external service
   * @param {string} entityType - Type of entity to delete
   * @param {string} externalId - External record ID
   * @param {Object} options - Additional options
   * @returns {Promise<boolean>} - Success status
   */
  async deleteRecord(entityType, externalId, options = {}) {
    throw new Error('Method deleteRecord must be implemented');
  }

  /**
   * Gets a record from the external service
   * @param {string} entityType - Type of entity to get
   * @param {string} externalId - External record ID
   * @param {Object} options - Additional options
   * @returns {Promise<Object|null>} - Record data or null if not found
   */
  async getRecord(entityType, externalId, options = {}) {
    throw new Error('Method getRecord must be implemented');
  }

  /**
   * Searches for records in the external service
   * @param {string} entityType - Type of entity to search
   * @param {Object} criteria - Search criteria
   * @param {Object} options - Additional options (limit, offset, etc.)
   * @returns {Promise<Array>} - Array of matching records
   */
  async searchRecords(entityType, criteria, options = {}) {
    throw new Error('Method searchRecords must be implemented');
  }

  /**
   * Upserts a record (create or update) in the external service
   * @param {string} entityType - Type of entity to upsert
   * @param {Object} data - Record data
   * @param {string[]} matchFields - Fields to match on for existing record
   * @param {Object} options - Additional options
   * @returns {Promise<{record: Object, created: boolean}>} - Result with record and creation flag
   */
  async upsertRecord(entityType, data, matchFields, options = {}) {
    throw new Error('Method upsertRecord must be implemented');
  }

  /**
   * Bulk creates records in the external service
   * @param {string} entityType - Type of entity to create
   * @param {Array} records - Array of record data
   * @param {Object} options - Additional options
   * @returns {Promise<Array>} - Array of created records with results
   */
  async bulkCreateRecords(entityType, records, options = {}) {
    throw new Error('Method bulkCreateRecords must be implemented');
  }

  /**
   * Bulk updates records in the external service
   * @param {string} entityType - Type of entity to update
   * @param {Array} records - Array of record data with external IDs
   * @param {Object} options - Additional options
   * @returns {Promise<Array>} - Array of update results
   */
  async bulkUpdateRecords(entityType, records, options = {}) {
    throw new Error('Method bulkUpdateRecords must be implemented');
  }

  /**
   * Bulk deletes records in the external service
   * @param {string} entityType - Type of entity to delete
   * @param {Array} externalIds - Array of external record IDs
   * @param {Object} options - Additional options
   * @returns {Promise<Array>} - Array of deletion results
   */
  async bulkDeleteRecords(entityType, externalIds, options = {}) {
    throw new Error('Method bulkDeleteRecords must be implemented');
  }

  /**
   * Gets supported entity types
   * @returns {Promise<Array>} - Array of supported entity types
   */
  async getSupportedEntityTypes() {
    throw new Error('Method getSupportedEntityTypes must be implemented');
  }

  /**
   * Gets schema for an entity type
   * @param {string} entityType - Type of entity
   * @returns {Promise<Object>} - Entity schema definition
   */
  async getEntitySchema(entityType) {
    throw new Error('Method getEntitySchema must be implemented');
  }

  /**
   * Validates record data against schema
   * @param {string} entityType - Type of entity
   * @param {Object} data - Record data to validate
   * @returns {Promise<{isValid: boolean, errors: Array}>} - Validation result
   */
  async validateRecord(entityType, data) {
    throw new Error('Method validateRecord must be implemented');
  }

  /**
   * Gets service capabilities and limits
   * @returns {Promise<Object>} - Service capabilities
   */
  async getServiceCapabilities() {
    throw new Error('Method getServiceCapabilities must be implemented');
  }

  /**
   * Gets service health status
   * @returns {Promise<Object>} - Health status
   */
  async getServiceHealth() {
    throw new Error('Method getServiceHealth must be implemented');
  }

  /**
   * Gets service metrics
   * @returns {Promise<Object>} - Service metrics
   */
  async getServiceMetrics() {
    throw new Error('Method getServiceMetrics must be implemented');
  }

  /**
   * Executes a custom operation
   * @param {string} operation - Operation name
   * @param {Object} parameters - Operation parameters
   * @param {Object} options - Additional options
   * @returns {Promise<any>} - Operation result
   */
  async executeCustomOperation(operation, parameters, options = {}) {
    throw new Error('Method executeCustomOperation must be implemented');
  }

  /**
   * Sets up webhooks in the external service
   * @param {string} webhookUrl - URL to receive webhooks
   * @param {Array} events - Array of events to subscribe to
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} - Webhook configuration
   */
  async setupWebhooks(webhookUrl, events, options = {}) {
    throw new Error('Method setupWebhooks must be implemented');
  }

  /**
   * Removes webhooks from the external service
   * @param {string} webhookId - Webhook ID to remove
   * @returns {Promise<boolean>} - Success status
   */
  async removeWebhooks(webhookId) {
    throw new Error('Method removeWebhooks must be implemented');
  }

  /**
   * Authenticates with the external service
   * @param {Object} credentials - Authentication credentials
   * @returns {Promise<Object>} - Authentication result
   */
  async authenticate(credentials) {
    throw new Error('Method authenticate must be implemented');
  }

  /**
   * Refreshes authentication token if applicable
   * @returns {Promise<Object>} - New authentication result
   */
  async refreshAuthentication() {
    throw new Error('Method refreshAuthentication must be implemented');
  }

  /**
   * Gets current authentication status
   * @returns {Promise<Object>} - Authentication status
   */
  async getAuthenticationStatus() {
    throw new Error('Method getAuthenticationStatus must be implemented');
  }
}

module.exports = IExternalService;