/**
 * Custom Record Domain Entity
 * Represents a record in the target custom application
 */

const RecordStatus = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DELETED: 'deleted',
  PENDING: 'pending',
  ARCHIVED: 'archived'
};

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  UPSERT: 'upsert'
};

class CustomRecord {
  constructor({
    id = null,
    externalId = null,
    entityType,
    data = {},
    metadata = {},
    status = RecordStatus.ACTIVE,
    version = 1,
    createdAt = new Date(),
    updatedAt = new Date(),
    createdBy = null,
    updatedBy = null
  }) {
    this.id = id;
    this.externalId = externalId;
    this.entityType = entityType;
    this.data = data;
    this.metadata = metadata;
    this.status = status;
    this.version = version;
    this.createdAt = new Date(createdAt);
    this.updatedAt = new Date(updatedAt);
    this.createdBy = createdBy;
    this.updatedBy = updatedBy;
  }

  /**
   * Creates record from Integration Event data
   */
  static fromIntegrationEvent(event) {
    return new CustomRecord({
      externalId: event.eventId,
      entityType: event.entityType,
      data: event.payload?.data || {},
      metadata: {
        sourceSystem: event.sourceSystem?.toObject(),
        correlationId: event.getCorrelationId(),
        tenantId: event.getTenantId(),
        originalTimestamp: event.timestamp.toISOString()
      },
      createdBy: event.getUserId(),
      updatedBy: event.getUserId()
    });
  }

  /**
   * Updates record from Integration Event data
   */
  updateFromIntegrationEvent(event) {
    this.data = { ...this.data, ...(event.payload?.data || {}) };
    this.metadata = {
      ...this.metadata,
      lastUpdateSource: event.sourceSystem?.toObject(),
      lastCorrelationId: event.getCorrelationId(),
      lastUpdateTimestamp: event.timestamp.toISOString()
    };
    this.updatedAt = new Date();
    this.updatedBy = event.getUserId();
    this.version += 1;
    return this;
  }

  /**
   * Gets a specific data field
   */
  getDataField(fieldName, defaultValue = null) {
    return this.data[fieldName] ?? defaultValue;
  }

  /**
   * Sets a specific data field
   */
  setDataField(fieldName, value) {
    this.data[fieldName] = value;
    this.updatedAt = new Date();
    return this;
  }

  /**
   * Gets a specific metadata field
   */
  getMetadataField(fieldName, defaultValue = null) {
    return this.metadata[fieldName] ?? defaultValue;
  }

  /**
   * Sets a specific metadata field
   */
  setMetadataField(fieldName, value) {
    this.metadata[fieldName] = value;
    return this;
  }

  /**
   * Marks record as deleted
   */
  markAsDeleted(deletedBy = null) {
    this.status = RecordStatus.DELETED;
    this.updatedAt = new Date();
    this.updatedBy = deletedBy;
    this.version += 1;
    return this;
  }

  /**
   * Marks record as inactive
   */
  markAsInactive(updatedBy = null) {
    this.status = RecordStatus.INACTIVE;
    this.updatedAt = new Date();
    this.updatedBy = updatedBy;
    this.version += 1;
    return this;
  }

  /**
   * Marks record as active
   */
  markAsActive(updatedBy = null) {
    this.status = RecordStatus.ACTIVE;
    this.updatedAt = new Date();
    this.updatedBy = updatedBy;
    this.version += 1;
    return this;
  }

  /**
   * Checks if record is active
   */
  isActive() {
    return this.status === RecordStatus.ACTIVE;
  }

  /**
   * Checks if record is deleted
   */
  isDeleted() {
    return this.status === RecordStatus.DELETED;
  }

  /**
   * Checks if record is inactive
   */
  isInactive() {
    return this.status === RecordStatus.INACTIVE;
  }

  /**
   * Gets the tenant ID from metadata
   */
  getTenantId() {
    return this.getMetadataField('tenantId');
  }

  /**
   * Gets the source system from metadata
   */
  getSourceSystem() {
    return this.getMetadataField('sourceSystem');
  }

  /**
   * Gets the correlation ID from metadata
   */
  getCorrelationId() {
    return this.getMetadataField('correlationId');
  }

  /**
   * Checks if record has been modified since a given date
   */
  isModifiedSince(date) {
    return this.updatedAt > new Date(date);
  }

  /**
   * Calculates age of record in milliseconds
   */
  getAgeMs() {
    return Date.now() - this.createdAt.getTime();
  }

  /**
   * Calculates time since last update in milliseconds
   */
  getTimeSinceLastUpdateMs() {
    return Date.now() - this.updatedAt.getTime();
  }

  /**
   * Validates record data
   */
  validate() {
    const errors = [];

    if (!this.entityType || typeof this.entityType !== 'string') {
      errors.push('Invalid or missing entityType');
    }

    if (!Object.values(RecordStatus).includes(this.status)) {
      errors.push('Invalid status');
    }

    if (typeof this.data !== 'object' || this.data === null) {
      errors.push('Data must be an object');
    }

    if (typeof this.metadata !== 'object' || this.metadata === null) {
      errors.push('Metadata must be an object');
    }

    if (typeof this.version !== 'number' || this.version < 1) {
      errors.push('Version must be a positive number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Converts to database object
   */
  toDbObject() {
    return {
      id: this.id,
      externalId: this.externalId,
      entityType: this.entityType,
      data: JSON.stringify(this.data),
      metadata: JSON.stringify(this.metadata),
      status: this.status,
      version: this.version,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      createdBy: this.createdBy,
      updatedBy: this.updatedBy
    };
  }

  /**
   * Creates CustomRecord from database object
   */
  static fromDbObject(dbObj) {
    return new CustomRecord({
      id: dbObj.id,
      externalId: dbObj.externalId,
      entityType: dbObj.entityType,
      data: dbObj.data ? JSON.parse(dbObj.data) : {},
      metadata: dbObj.metadata ? JSON.parse(dbObj.metadata) : {},
      status: dbObj.status,
      version: dbObj.version,
      createdAt: dbObj.createdAt,
      updatedAt: dbObj.updatedAt,
      createdBy: dbObj.createdBy,
      updatedBy: dbObj.updatedBy
    });
  }

  /**
   * Converts to JSON for API responses
   */
  toJson() {
    return {
      id: this.id,
      externalId: this.externalId,
      entityType: this.entityType,
      data: this.data,
      metadata: this.metadata,
      status: this.status,
      version: this.version,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      createdBy: this.createdBy,
      updatedBy: this.updatedBy
    };
  }

  /**
   * Creates a copy of the record
   */
  clone() {
    return new CustomRecord({
      id: this.id,
      externalId: this.externalId,
      entityType: this.entityType,
      data: JSON.parse(JSON.stringify(this.data)),
      metadata: JSON.parse(JSON.stringify(this.metadata)),
      status: this.status,
      version: this.version,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy
    });
  }

  /**
   * Merges data from another record
   */
  mergeData(otherRecord) {
    if (otherRecord instanceof CustomRecord) {
      this.data = { ...this.data, ...otherRecord.data };
      this.metadata = { ...this.metadata, ...otherRecord.metadata };
      this.updatedAt = new Date();
      this.version += 1;
    }
    return this;
  }

  /**
   * Gets a summary for logging
   */
  toLogSummary() {
    return {
      id: this.id,
      externalId: this.externalId,
      entityType: this.entityType,
      status: this.status,
      version: this.version,
      dataKeys: Object.keys(this.data),
      tenantId: this.getTenantId()
    };
  }
}

module.exports = {
  CustomRecord,
  RecordStatus,
  OperationType
};