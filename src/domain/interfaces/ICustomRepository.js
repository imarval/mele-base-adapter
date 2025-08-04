/**
 * Custom Repository Interface
 * Defines the contract for custom record persistence operations
 */

class ICustomRepository {
  /**
   * Creates a new record
   * @param {CustomRecord} record - The record to create
   * @returns {Promise<CustomRecord>} - The created record with ID
   */
  async createRecord(record) {
    throw new Error('Method createRecord must be implemented');
  }

  /**
   * Updates an existing record
   * @param {CustomRecord} record - The record to update
   * @returns {Promise<CustomRecord>} - The updated record
   */
  async updateRecord(record) {
    throw new Error('Method updateRecord must be implemented');
  }

  /**
   * Deletes a record
   * @param {string|number} id - The record ID
   * @returns {Promise<boolean>} - Success status
   */
  async deleteRecord(id) {
    throw new Error('Method deleteRecord must be implemented');
  }

  /**
   * Gets a record by ID
   * @param {string|number} id - The record ID
   * @returns {Promise<CustomRecord|null>} - The record or null if not found
   */
  async getRecordById(id) {
    throw new Error('Method getRecordById must be implemented');
  }

  /**
   * Gets a record by external ID
   * @param {string} externalId - The external ID
   * @returns {Promise<CustomRecord|null>} - The record or null if not found
   */
  async getRecordByExternalId(externalId) {
    throw new Error('Method getRecordByExternalId must be implemented');
  }

  /**
   * Gets records by entity type
   * @param {string} entityType - The entity type
   * @param {number} limit - Maximum number of records to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<CustomRecord[]>} - Array of records
   */
  async getRecordsByEntityType(entityType, limit = 100, offset = 0) {
    throw new Error('Method getRecordsByEntityType must be implemented');
  }

  /**
   * Gets records by status
   * @param {string} status - The status to filter by
   * @param {number} limit - Maximum number of records to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<CustomRecord[]>} - Array of records
   */
  async getRecordsByStatus(status, limit = 100, offset = 0) {
    throw new Error('Method getRecordsByStatus must be implemented');
  }

  /**
   * Searches records by criteria
   * @param {Object} criteria - Search criteria
   * @param {number} limit - Maximum number of records to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<CustomRecord[]>} - Array of matching records
   */
  async searchRecords(criteria, limit = 100, offset = 0) {
    throw new Error('Method searchRecords must be implemented');
  }

  /**
   * Upserts a record (create or update)
   * @param {CustomRecord} record - The record to upsert
   * @param {string[]} matchFields - Fields to match on for existing record
   * @returns {Promise<{record: CustomRecord, created: boolean}>} - Result with record and creation flag
   */
  async upsertRecord(record, matchFields = ['externalId']) {
    throw new Error('Method upsertRecord must be implemented');
  }

  /**
   * Gets records modified since a date
   * @param {Date} since - Date to check modifications since
   * @param {string} entityType - Optional entity type filter
   * @param {number} limit - Maximum number of records to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<CustomRecord[]>} - Array of modified records
   */
  async getRecordsModifiedSince(since, entityType = null, limit = 100, offset = 0) {
    throw new Error('Method getRecordsModifiedSince must be implemented');
  }

  /**
   * Bulk creates records
   * @param {CustomRecord[]} records - Array of records to create
   * @returns {Promise<CustomRecord[]>} - Array of created records
   */
  async bulkCreateRecords(records) {
    throw new Error('Method bulkCreateRecords must be implemented');
  }

  /**
   * Bulk updates records
   * @param {CustomRecord[]} records - Array of records to update
   * @returns {Promise<CustomRecord[]>} - Array of updated records
   */
  async bulkUpdateRecords(records) {
    throw new Error('Method bulkUpdateRecords must be implemented');
  }

  /**
   * Bulk deletes records
   * @param {Array<string|number>} ids - Array of record IDs to delete
   * @returns {Promise<number>} - Number of deleted records
   */
  async bulkDeleteRecords(ids) {
    throw new Error('Method bulkDeleteRecords must be implemented');
  }

  /**
   * Gets record count by criteria
   * @param {Object} criteria - Search criteria
   * @returns {Promise<number>} - Count of matching records
   */
  async getRecordCount(criteria = {}) {
    throw new Error('Method getRecordCount must be implemented');
  }

  /**
   * Gets records by tenant ID
   * @param {string} tenantId - The tenant ID
   * @param {number} limit - Maximum number of records to return
   * @param {number} offset - Offset for pagination
   * @returns {Promise<CustomRecord[]>} - Array of records
   */
  async getRecordsByTenantId(tenantId, limit = 100, offset = 0) {
    throw new Error('Method getRecordsByTenantId must be implemented');
  }

  /**
   * Archives old records
   * @param {Date} olderThan - Archive records older than this date
   * @param {string[]} statuses - Only archive records with these statuses
   * @returns {Promise<number>} - Number of archived records
   */
  async archiveOldRecords(olderThan, statuses = ['inactive']) {
    throw new Error('Method archiveOldRecords must be implemented');
  }

  /**
   * Gets record statistics
   * @param {Date} fromDate - Start date for statistics
   * @param {Date} toDate - End date for statistics
   * @returns {Promise<Object>} - Statistics object
   */
  async getRecordStatistics(fromDate, toDate) {
    throw new Error('Method getRecordStatistics must be implemented');
  }

  /**
   * Validates record data against schema
   * @param {CustomRecord} record - The record to validate
   * @returns {Promise<{isValid: boolean, errors: string[]}>} - Validation result
   */
  async validateRecord(record) {
    throw new Error('Method validateRecord must be implemented');
  }

  /**
   * Checks if record exists by criteria
   * @param {Object} criteria - Search criteria
   * @returns {Promise<boolean>} - True if record exists
   */
  async recordExists(criteria) {
    throw new Error('Method recordExists must be implemented');
  }

  /**
   * Gets unique values for a field
   * @param {string} fieldName - The field name
   * @param {string} entityType - Optional entity type filter
   * @returns {Promise<Array>} - Array of unique values
   */
  async getUniqueFieldValues(fieldName, entityType = null) {
    throw new Error('Method getUniqueFieldValues must be implemented');
  }
}

module.exports = ICustomRepository;