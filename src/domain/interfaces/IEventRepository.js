/**
 * Event Repository Interface
 * Defines the contract for event persistence operations
 */

class IEventRepository {
  /**
   * Saves an integration event
   * @param {IntegrationEvent} event - The event to save
   * @returns {Promise<boolean>} - Success status
   */
  async saveEvent(event) {
    throw new Error('Method saveEvent must be implemented');
  }

  /**
   * Gets an event by its ID
   * @param {string} eventId - The event ID
   * @returns {Promise<IntegrationEvent|null>} - The event or null if not found
   */
  async getEventById(eventId) {
    throw new Error('Method getEventById must be implemented');
  }

  /**
   * Gets events by entity type
   * @param {string} entityType - The entity type to filter by
   * @param {number} limit - Maximum number of events to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<IntegrationEvent[]>} - Array of events
   */
  async getEventsByEntityType(entityType, limit = 100, offset = 0) {
    throw new Error('Method getEventsByEntityType must be implemented');
  }

  /**
   * Gets events by status
   * @param {string} status - The status to filter by
   * @param {number} limit - Maximum number of events to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<IntegrationEvent[]>} - Array of events
   */
  async getEventsByStatus(status, limit = 100, offset = 0) {
    throw new Error('Method getEventsByStatus must be implemented');
  }

  /**
   * Gets pending events (not processed)
   * @param {number} limit - Maximum number of events to return
   * @returns {Promise<IntegrationEvent[]>} - Array of pending events
   */
  async getPendingEvents(limit = 100) {
    throw new Error('Method getPendingEvents must be implemented');
  }

  /**
   * Gets failed events
   * @param {number} limit - Maximum number of events to return
   * @param {number} maxRetries - Maximum retry count to consider
   * @returns {Promise<IntegrationEvent[]>} - Array of failed events
   */
  async getFailedEvents(limit = 100, maxRetries = 3) {
    throw new Error('Method getFailedEvents must be implemented');
  }

  /**
   * Updates an event
   * @param {IntegrationEvent} event - The event to update
   * @returns {Promise<boolean>} - Success status
   */
  async updateEvent(event) {
    throw new Error('Method updateEvent must be implemented');
  }

  /**
   * Updates event status
   * @param {string} eventId - The event ID
   * @param {string} status - The new status
   * @param {string} errorMessage - Error message if applicable
   * @returns {Promise<boolean>} - Success status
   */
  async updateEventStatus(eventId, status, errorMessage = null) {
    throw new Error('Method updateEventStatus must be implemented');
  }

  /**
   * Deletes old events
   * @param {Date} olderThan - Delete events older than this date
   * @param {string[]} statuses - Only delete events with these statuses
   * @returns {Promise<number>} - Number of deleted events
   */
  async deleteOldEvents(olderThan, statuses = ['completed']) {
    throw new Error('Method deleteOldEvents must be implemented');
  }

  /**
   * Gets event statistics
   * @param {Date} fromDate - Start date for statistics
   * @param {Date} toDate - End date for statistics
   * @returns {Promise<Object>} - Statistics object
   */
  async getEventStatistics(fromDate, toDate) {
    throw new Error('Method getEventStatistics must be implemented');
  }

  /**
   * Checks if an event exists
   * @param {string} eventId - The event ID
   * @returns {Promise<boolean>} - True if event exists
   */
  async eventExists(eventId) {
    throw new Error('Method eventExists must be implemented');
  }

  /**
   * Gets events in a date range
   * @param {Date} fromDate - Start date
   * @param {Date} toDate - End date
   * @param {number} limit - Maximum number of events to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<IntegrationEvent[]>} - Array of events
   */
  async getEventsInDateRange(fromDate, toDate, limit = 100, offset = 0) {
    throw new Error('Method getEventsInDateRange must be implemented');
  }

  /**
   * Bulk saves events
   * @param {IntegrationEvent[]} events - Array of events to save
   * @returns {Promise<number>} - Number of successfully saved events
   */
  async bulkSaveEvents(events) {
    throw new Error('Method bulkSaveEvents must be implemented');
  }

  /**
   * Gets events by correlation ID
   * @param {string} correlationId - The correlation ID
   * @returns {Promise<IntegrationEvent[]>} - Array of events
   */
  async getEventsByCorrelationId(correlationId) {
    throw new Error('Method getEventsByCorrelationId must be implemented');
  }

  /**
   * Gets events by tenant ID
   * @param {string} tenantId - The tenant ID
   * @param {number} limit - Maximum number of events to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<IntegrationEvent[]>} - Array of events
   */
  async getEventsByTenantId(tenantId, limit = 100, offset = 0) {
    throw new Error('Method getEventsByTenantId must be implemented');
  }
}

module.exports = IEventRepository;