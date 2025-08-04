/**
 * Integration Event Domain Entity
 * Represents an integration event from IntegrationBridge
 */

const EventType = {
  CREATE: 'Create',
  UPDATE: 'Update', 
  DELETE: 'Delete',
  SYNC: 'Sync'
};

const EntityType = {
  PRODUCT: 'Product',
  USER: 'User',
  STORE: 'Store',
  INVOICE: 'Invoice',
  SHIFT: 'Shift',
  ZETA_REPORT: 'ZetaReport',
  CUSTOM: 'Custom'
};

const EventStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  RETRYING: 'retrying'
};

class SourceSystem {
  constructor({ erpName, instanceId }) {
    this.erpName = erpName;
    this.instanceId = instanceId;
  }

  static fromObject(obj) {
    if (!obj) return null;
    return new SourceSystem({
      erpName: obj.erpName || obj.ErpName,
      instanceId: obj.instanceId || obj.InstanceId
    });
  }

  toObject() {
    return {
      erpName: this.erpName,
      instanceId: this.instanceId
    };
  }
}

class MetaData {
  constructor({ version, schemaVersion, ...additionalData } = {}) {
    this.version = version;
    this.schemaVersion = schemaVersion;
    this.additionalData = additionalData;
  }

  static fromObject(obj) {
    if (!obj) return null;
    return new MetaData(obj);
  }

  toObject() {
    return {
      version: this.version,
      schemaVersion: this.schemaVersion,
      ...this.additionalData
    };
  }
}

class Payload {
  constructor({ data, metadata } = {}) {
    this.data = data;
    this.metadata = MetaData.fromObject(metadata);
  }

  static fromObject(obj) {
    if (!obj) return null;
    return new Payload({
      data: obj.data || obj.Data,
      metadata: obj.metadata || obj.Metadata
    });
  }

  toObject() {
    return {
      data: this.data,
      metadata: this.metadata?.toObject()
    };
  }
}

class Header {
  constructor({ correlationId, tenantId, userId, ...additionalHeaders } = {}) {
    this.correlationId = correlationId;
    this.tenantId = tenantId;
    this.userId = userId;
    this.additionalHeaders = additionalHeaders;
  }

  static fromObject(obj) {
    if (!obj) return null;
    return new Header(obj);
  }

  toObject() {
    return {
      correlationId: this.correlationId,
      tenantId: this.tenantId,
      userId: this.userId,
      ...this.additionalHeaders
    };
  }
}

class Context {
  constructor({ header, retryCount = 0, ...additionalContext } = {}) {
    this.header = Header.fromObject(header);
    this.retryCount = retryCount;
    this.additionalContext = additionalContext;
  }

  static fromObject(obj) {
    if (!obj) return null;
    return new Context({
      header: obj.header || obj.Header,
      retryCount: obj.retryCount || obj.RetryCount || 0,
      ...obj
    });
  }

  toObject() {
    return {
      header: this.header?.toObject(),
      retryCount: this.retryCount,
      ...this.additionalContext
    };
  }
}

class IntegrationEvent {
  constructor({
    eventType,
    entityType,
    eventId,
    timestamp,
    sourceSystem,
    payload,
    context,
    status = EventStatus.PENDING,
    errorMessage = null,
    processedAt = null,
    createdAt = new Date()
  }) {
    this.eventType = eventType;
    this.entityType = entityType;
    this.eventId = eventId;
    this.timestamp = new Date(timestamp);
    this.sourceSystem = SourceSystem.fromObject(sourceSystem);
    this.payload = Payload.fromObject(payload);
    this.context = Context.fromObject(context);
    this.status = status;
    this.errorMessage = errorMessage;
    this.processedAt = processedAt ? new Date(processedAt) : null;
    this.createdAt = new Date(createdAt);
  }

  /**
   * Creates IntegrationEvent from IntegrationBridge DTO
   */
  static fromIntegrationBridgeDto(dto) {
    return new IntegrationEvent({
      eventType: dto.eventType || dto.EventType,
      entityType: dto.entityType || dto.EntityType,
      eventId: dto.eventId || dto.EventId,
      timestamp: dto.timeStamp || dto.TimeStamp,
      sourceSystem: dto.sourceSystem || dto.SourceSystem,
      payload: dto.payload || dto.Payload,
      context: dto.context || dto.Context
    });
  }

  /**
   * Converts to IntegrationBridge DTO format
   */
  toIntegrationBridgeDto() {
    return {
      eventType: this.eventType,
      entityType: this.entityType,
      eventId: this.eventId,
      timeStamp: this.timestamp.toISOString(),
      sourceSystem: this.sourceSystem?.toObject(),
      payload: this.payload?.toObject(),
      context: this.context?.toObject()
    };
  }

  /**
   * Converts to database object
   */
  toDbObject() {
    return {
      eventId: this.eventId,
      eventType: this.eventType,
      entityType: this.entityType,
      timestamp: this.timestamp.toISOString(),
      sourceSystem: JSON.stringify(this.sourceSystem?.toObject()),
      payload: JSON.stringify(this.payload?.toObject()),
      context: JSON.stringify(this.context?.toObject()),
      status: this.status,
      errorMessage: this.errorMessage,
      processedAt: this.processedAt?.toISOString(),
      createdAt: this.createdAt.toISOString()
    };
  }

  /**
   * Creates IntegrationEvent from database object
   */
  static fromDbObject(dbObj) {
    return new IntegrationEvent({
      eventType: dbObj.eventType,
      entityType: dbObj.entityType,
      eventId: dbObj.eventId,
      timestamp: dbObj.timestamp,
      sourceSystem: dbObj.sourceSystem ? JSON.parse(dbObj.sourceSystem) : null,
      payload: dbObj.payload ? JSON.parse(dbObj.payload) : null,
      context: dbObj.context ? JSON.parse(dbObj.context) : null,
      status: dbObj.status,
      errorMessage: dbObj.errorMessage,
      processedAt: dbObj.processedAt,
      createdAt: dbObj.createdAt
    });
  }

  /**
   * Marks event as processing
   */
  markAsProcessing() {
    this.status = EventStatus.PROCESSING;
  }

  /**
   * Marks event as completed
   */
  markAsCompleted() {
    this.status = EventStatus.COMPLETED;
    this.processedAt = new Date();
    this.errorMessage = null;
  }

  /**
   * Marks event as failed
   */
  markAsFailed(errorMessage) {
    this.status = EventStatus.FAILED;
    this.errorMessage = errorMessage;
    this.processedAt = new Date();
  }

  /**
   * Increments retry count and marks as retrying
   */
  incrementRetry() {
    if (!this.context) {
      this.context = new Context({ retryCount: 0 });
    }
    this.context.retryCount++;
    this.status = EventStatus.RETRYING;
  }

  /**
   * Checks if event can be retried
   */
  canRetry(maxRetries = 3) {
    const retryCount = this.context?.retryCount || 0;
    return this.status === EventStatus.FAILED && retryCount < maxRetries;
  }

  /**
   * Gets retry count
   */
  getRetryCount() {
    return this.context?.retryCount || 0;
  }

  /**
   * Validates event structure
   */
  validate() {
    const errors = [];

    if (!this.eventType || !Object.values(EventType).includes(this.eventType)) {
      errors.push('Invalid or missing eventType');
    }

    if (!this.entityType || !Object.values(EntityType).includes(this.entityType)) {
      errors.push('Invalid or missing entityType');
    }

    if (!this.eventId || typeof this.eventId !== 'string') {
      errors.push('Invalid or missing eventId');
    }

    if (!this.timestamp || !(this.timestamp instanceof Date)) {
      errors.push('Invalid or missing timestamp');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Checks if event is for a specific entity type
   */
  isForEntityType(entityType) {
    return this.entityType === entityType;
  }

  /**
   * Checks if event is of a specific type
   */
  isEventType(eventType) {
    return this.eventType === eventType;
  }

  /**
   * Gets tenant ID from context
   */
  getTenantId() {
    return this.context?.header?.tenantId;
  }

  /**
   * Gets user ID from context
   */
  getUserId() {
    return this.context?.header?.userId;
  }

  /**
   * Gets correlation ID from context
   */
  getCorrelationId() {
    return this.context?.header?.correlationId;
  }
}

module.exports = {
  IntegrationEvent,
  SourceSystem,
  MetaData,
  Payload,
  Header,
  Context,
  EventType,
  EntityType,
  EventStatus
};