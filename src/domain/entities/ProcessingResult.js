/**
 * Processing Result Domain Entity
 * Represents the result of processing an integration event
 */

const ResultStatus = {
  SUCCESS: 'success',
  PARTIAL_SUCCESS: 'partial_success',
  FAILURE: 'failure',
  SKIPPED: 'skipped'
};

const ResultCode = {
  // Success codes
  CREATED: 'CREATED',
  UPDATED: 'UPDATED',
  DELETED: 'DELETED',
  SYNCHRONIZED: 'SYNCHRONIZED',
  
  // Error codes
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE: 'DUPLICATE',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  
  // Skip codes
  NO_CHANGES: 'NO_CHANGES',
  UNSUPPORTED_OPERATION: 'UNSUPPORTED_OPERATION',
  DISABLED: 'DISABLED'
};

class ProcessingMetrics {
  constructor({
    processingTimeMs = 0,
    externalApiCalls = 0,
    recordsProcessed = 0,
    recordsCreated = 0,
    recordsUpdated = 0,
    recordsDeleted = 0,
    recordsSkipped = 0,
    recordsFailed = 0
  } = {}) {
    this.processingTimeMs = processingTimeMs;
    this.externalApiCalls = externalApiCalls;
    this.recordsProcessed = recordsProcessed;
    this.recordsCreated = recordsCreated;
    this.recordsUpdated = recordsUpdated;
    this.recordsDeleted = recordsDeleted;
    this.recordsSkipped = recordsSkipped;
    this.recordsFailed = recordsFailed;
  }

  toObject() {
    return {
      processingTimeMs: this.processingTimeMs,
      externalApiCalls: this.externalApiCalls,
      recordsProcessed: this.recordsProcessed,
      recordsCreated: this.recordsCreated,
      recordsUpdated: this.recordsUpdated,
      recordsDeleted: this.recordsDeleted,
      recordsSkipped: this.recordsSkipped,
      recordsFailed: this.recordsFailed
    };
  }
}

class ProcessingResult {
  constructor({
    eventId,
    status = ResultStatus.SUCCESS,
    resultCode = ResultCode.SYNCHRONIZED,
    message = '',
    data = null,
    error = null,
    metrics = new ProcessingMetrics(),
    additionalInfo = {},
    timestamp = new Date()
  }) {
    this.eventId = eventId;
    this.status = status;
    this.resultCode = resultCode;
    this.message = message;
    this.data = data;
    this.error = error;
    this.metrics = metrics instanceof ProcessingMetrics ? metrics : new ProcessingMetrics(metrics);
    this.additionalInfo = additionalInfo;
    this.timestamp = new Date(timestamp);
  }

  /**
   * Creates a successful result
   */
  static success(eventId, resultCode = ResultCode.SYNCHRONIZED, message = 'Event processed successfully', data = null) {
    return new ProcessingResult({
      eventId,
      status: ResultStatus.SUCCESS,
      resultCode,
      message,
      data
    });
  }

  /**
   * Creates a failure result
   */
  static failure(eventId, resultCode = ResultCode.UNKNOWN_ERROR, message = 'Event processing failed', error = null) {
    return new ProcessingResult({
      eventId,
      status: ResultStatus.FAILURE,
      resultCode,
      message,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
  }

  /**
   * Creates a skipped result
   */
  static skipped(eventId, resultCode = ResultCode.NO_CHANGES, message = 'Event processing skipped') {
    return new ProcessingResult({
      eventId,
      status: ResultStatus.SKIPPED,
      resultCode,
      message
    });
  }

  /**
   * Creates a partial success result
   */
  static partialSuccess(eventId, message = 'Event partially processed', data = null, error = null) {
    return new ProcessingResult({
      eventId,
      status: ResultStatus.PARTIAL_SUCCESS,
      resultCode: ResultCode.SYNCHRONIZED,
      message,
      data,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error
    });
  }

  /**
   * Checks if result is successful
   */
  isSuccess() {
    return this.status === ResultStatus.SUCCESS;
  }

  /**
   * Checks if result is a failure
   */
  isFailure() {
    return this.status === ResultStatus.FAILURE;
  }

  /**
   * Checks if result is skipped
   */
  isSkipped() {
    return this.status === ResultStatus.SKIPPED;
  }

  /**
   * Checks if result is partial success
   */
  isPartialSuccess() {
    return this.status === ResultStatus.PARTIAL_SUCCESS;
  }

  /**
   * Sets processing metrics
   */
  setMetrics(metrics) {
    this.metrics = metrics instanceof ProcessingMetrics ? metrics : new ProcessingMetrics(metrics);
    return this;
  }

  /**
   * Adds additional information
   */
  addInfo(key, value) {
    this.additionalInfo[key] = value;
    return this;
  }

  /**
   * Sets external ID if applicable
   */
  setExternalId(externalId) {
    this.additionalInfo.externalId = externalId;
    return this;
  }

  /**
   * Sets the target system record ID
   */
  setTargetRecordId(recordId) {
    this.additionalInfo.targetRecordId = recordId;
    return this;
  }

  /**
   * Gets error message for logging
   */
  getErrorMessage() {
    if (this.error && typeof this.error === 'object') {
      return this.error.message || JSON.stringify(this.error);
    }
    return this.error || this.message;
  }

  /**
   * Converts to database object
   */
  toDbObject() {
    return {
      eventId: this.eventId,
      status: this.status,
      resultCode: this.resultCode,
      message: this.message,
      data: JSON.stringify(this.data),
      error: JSON.stringify(this.error),
      metrics: JSON.stringify(this.metrics.toObject()),
      additionalInfo: JSON.stringify(this.additionalInfo),
      timestamp: this.timestamp.toISOString()
    };
  }

  /**
   * Creates ProcessingResult from database object
   */
  static fromDbObject(dbObj) {
    return new ProcessingResult({
      eventId: dbObj.eventId,
      status: dbObj.status,
      resultCode: dbObj.resultCode,
      message: dbObj.message,
      data: dbObj.data ? JSON.parse(dbObj.data) : null,
      error: dbObj.error ? JSON.parse(dbObj.error) : null,
      metrics: dbObj.metrics ? JSON.parse(dbObj.metrics) : {},
      additionalInfo: dbObj.additionalInfo ? JSON.parse(dbObj.additionalInfo) : {},
      timestamp: dbObj.timestamp
    });
  }

  /**
   * Converts to JSON for API responses
   */
  toJson() {
    return {
      eventId: this.eventId,
      status: this.status,
      resultCode: this.resultCode,
      message: this.message,
      data: this.data,
      error: this.error,
      metrics: this.metrics.toObject(),
      additionalInfo: this.additionalInfo,
      timestamp: this.timestamp.toISOString()
    };
  }

  /**
   * Creates a summary for logging
   */
  toLogSummary() {
    const summary = {
      eventId: this.eventId,
      status: this.status,
      resultCode: this.resultCode,
      message: this.message,
      processingTimeMs: this.metrics.processingTimeMs
    };

    if (this.error) {
      summary.error = this.getErrorMessage();
    }

    if (this.additionalInfo.targetRecordId) {
      summary.targetRecordId = this.additionalInfo.targetRecordId;
    }

    return summary;
  }

  /**
   * Validates the result structure
   */
  validate() {
    const errors = [];

    if (!this.eventId || typeof this.eventId !== 'string') {
      errors.push('Invalid or missing eventId');
    }

    if (!Object.values(ResultStatus).includes(this.status)) {
      errors.push('Invalid status');
    }

    if (!Object.values(ResultCode).includes(this.resultCode)) {
      errors.push('Invalid resultCode');
    }

    if (typeof this.message !== 'string') {
      errors.push('Message must be a string');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = {
  ProcessingResult,
  ProcessingMetrics,
  ResultStatus,
  ResultCode
};