/**
 * Integration Service
 * Core domain service for processing integration events
 */

const { ProcessingResult, ResultStatus, ResultCode } = require('../entities/ProcessingResult');
const { CustomRecord } = require('../entities/CustomRecord');
const { EventStatus } = require('../entities/IntegrationEvent');

class IntegrationService {
  constructor(eventRepository, customRepository, externalService, logger) {
    this.eventRepository = eventRepository;
    this.customRepository = customRepository;
    this.externalService = externalService;
    this.logger = logger;
  }

  /**
   * Processes an integration event
   * @param {IntegrationEvent} event - The event to process
   * @returns {Promise<ProcessingResult>} - Processing result
   */
  async processEvent(event) {
    const startTime = Date.now();
    let result;

    try {
      // Validate event
      const validation = event.validate();
      if (!validation.isValid) {
        return ProcessingResult.failure(
          event.eventId,
          ResultCode.VALIDATION_ERROR,
          `Event validation failed: ${validation.errors.join(', ')}`
        );
      }

      // Mark event as processing
      event.markAsProcessing();
      await this.eventRepository.updateEvent(event);

      this.logger.info('Processing integration event', {
        eventId: event.eventId,
        eventType: event.eventType,
        entityType: event.entityType,
        tenantId: event.getTenantId()
      });

      // Process based on event type
      switch (event.eventType) {
        case 'Create':
          result = await this.handleCreateEvent(event);
          break;
        case 'Update':
          result = await this.handleUpdateEvent(event);
          break;
        case 'Delete':
          result = await this.handleDeleteEvent(event);
          break;
        case 'Sync':
          result = await this.handleSyncEvent(event);
          break;
        default:
          result = ProcessingResult.failure(
            event.eventId,
            ResultCode.UNSUPPORTED_OPERATION,
            `Unsupported event type: ${event.eventType}`
          );
      }

      // Update processing metrics
      const processingTime = Date.now() - startTime;
      result.setMetrics({ processingTimeMs: processingTime });

      // Update event status based on result
      if (result.isSuccess()) {
        event.markAsCompleted();
      } else if (result.isFailure()) {
        event.markAsFailed(result.getErrorMessage());
      }

      await this.eventRepository.updateEvent(event);

      this.logger.info('Event processing completed', {
        eventId: event.eventId,
        status: result.status,
        resultCode: result.resultCode,
        processingTimeMs: processingTime
      });

      return result;

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      this.logger.error('Error processing event', {
        eventId: event.eventId,
        error: error.message,
        stack: error.stack,
        processingTimeMs: processingTime
      });

      // Mark event as failed
      event.markAsFailed(error.message);
      await this.eventRepository.updateEvent(event);

      return ProcessingResult.failure(
        event.eventId,
        ResultCode.UNKNOWN_ERROR,
        `Processing error: ${error.message}`,
        error
      ).setMetrics({ processingTimeMs: processingTime });
    }
  }

  /**
   * Handles create event
   */
  async handleCreateEvent(event) {
    try {
      // Check if record already exists
      const existingRecord = await this.customRepository.getRecordByExternalId(event.eventId);
      if (existingRecord) {
        return ProcessingResult.failure(
          event.eventId,
          ResultCode.DUPLICATE,
          'Record already exists with this external ID'
        );
      }

      // Create record from event
      const record = CustomRecord.fromIntegrationEvent(event);

      // Validate record if external service supports it
      if (this.externalService.isConnected()) {
        const validation = await this.externalService.validateRecord(event.entityType, record.data);
        if (!validation.isValid) {
          return ProcessingResult.failure(
            event.eventId,
            ResultCode.VALIDATION_ERROR,
            `External validation failed: ${validation.errors.join(', ')}`
          );
        }

        // Create in external service
        const externalResult = await this.externalService.createRecord(
          event.entityType,
          record.data
        );
        
        record.setMetadataField('externalServiceId', externalResult.id);
      }

      // Save to local repository
      const savedRecord = await this.customRepository.createRecord(record);

      return ProcessingResult.success(
        event.eventId,
        ResultCode.CREATED,
        'Record created successfully',
        savedRecord.toJson()
      ).setTargetRecordId(savedRecord.id);

    } catch (error) {
      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        return ProcessingResult.failure(
          event.eventId,
          ResultCode.DUPLICATE,
          'Record already exists'
        );
      }
      throw error;
    }
  }

  /**
   * Handles update event
   */
  async handleUpdateEvent(event) {
    // Find existing record
    const existingRecord = await this.customRepository.getRecordByExternalId(event.eventId);
    if (!existingRecord) {
      return ProcessingResult.failure(
        event.eventId,
        ResultCode.NOT_FOUND,
        'Record not found for update'
      );
    }

    // Update record from event
    existingRecord.updateFromIntegrationEvent(event);

    // Update in external service if connected
    if (this.externalService.isConnected()) {
      const externalId = existingRecord.getMetadataField('externalServiceId');
      if (externalId) {
        await this.externalService.updateRecord(
          event.entityType,
          externalId,
          existingRecord.data
        );
      }
    }

    // Save to local repository
    const updatedRecord = await this.customRepository.updateRecord(existingRecord);

    return ProcessingResult.success(
      event.eventId,
      ResultCode.UPDATED,
      'Record updated successfully',
      updatedRecord.toJson()
    ).setTargetRecordId(updatedRecord.id);
  }

  /**
   * Handles delete event
   */
  async handleDeleteEvent(event) {
    // Find existing record
    const existingRecord = await this.customRepository.getRecordByExternalId(event.eventId);
    if (!existingRecord) {
      return ProcessingResult.skipped(
        event.eventId,
        ResultCode.NOT_FOUND,
        'Record not found for deletion'
      );
    }

    // Delete from external service if connected
    if (this.externalService.isConnected()) {
      const externalId = existingRecord.getMetadataField('externalServiceId');
      if (externalId) {
        await this.externalService.deleteRecord(event.entityType, externalId);
      }
    }

    // Mark as deleted in local repository (soft delete)
    existingRecord.markAsDeleted(event.getUserId());
    await this.customRepository.updateRecord(existingRecord);

    return ProcessingResult.success(
      event.eventId,
      ResultCode.DELETED,
      'Record deleted successfully'
    ).setTargetRecordId(existingRecord.id);
  }

  /**
   * Handles sync event (create or update)
   */
  async handleSyncEvent(event) {
    // Try to find existing record
    const existingRecord = await this.customRepository.getRecordByExternalId(event.eventId);

    if (existingRecord) {
      // Update existing record
      return await this.handleUpdateEvent(event);
    } else {
      // Create new record
      return await this.handleCreateEvent(event);
    }
  }

  /**
   * Processes multiple events in batch
   * @param {IntegrationEvent[]} events - Array of events to process
   * @returns {Promise<ProcessingResult[]>} - Array of processing results
   */
  async processBatch(events) {
    const results = [];
    
    this.logger.info('Processing event batch', { 
      count: events.length,
      eventIds: events.map(e => e.eventId)
    });

    for (const event of events) {
      try {
        const result = await this.processEvent(event);
        results.push(result);
      } catch (error) {
        this.logger.error('Error in batch processing', {
          eventId: event.eventId,
          error: error.message
        });
        
        results.push(ProcessingResult.failure(
          event.eventId,
          ResultCode.UNKNOWN_ERROR,
          `Batch processing error: ${error.message}`,
          error
        ));
      }
    }

    const successCount = results.filter(r => r.isSuccess()).length;
    const failureCount = results.filter(r => r.isFailure()).length;
    const skippedCount = results.filter(r => r.isSkipped()).length;

    this.logger.info('Batch processing completed', {
      total: results.length,
      success: successCount,
      failure: failureCount,
      skipped: skippedCount
    });

    return results;
  }

  /**
   * Retries failed events
   * @param {number} maxRetries - Maximum number of retries
   * @returns {Promise<ProcessingResult[]>} - Array of retry results
   */
  async retryFailedEvents(maxRetries = 3) {
    const failedEvents = await this.eventRepository.getFailedEvents(100, maxRetries);
    
    if (failedEvents.length === 0) {
      this.logger.info('No failed events to retry');
      return [];
    }

    this.logger.info('Retrying failed events', { 
      count: failedEvents.length,
      maxRetries
    });

    const results = [];
    
    for (const event of failedEvents) {
      if (event.canRetry(maxRetries)) {
        event.incrementRetry();
        const result = await this.processEvent(event);
        results.push(result);
      } else {
        this.logger.warn('Event exceeded max retries', {
          eventId: event.eventId,
          retryCount: event.getRetryCount(),
          maxRetries
        });
      }
    }

    return results;
  }

  /**
   * Gets processing statistics
   * @param {Date} fromDate - Start date for statistics
   * @param {Date} toDate - End date for statistics
   * @returns {Promise<Object>} - Processing statistics
   */
  async getProcessingStatistics(fromDate, toDate) {
    const eventStats = await this.eventRepository.getEventStatistics(fromDate, toDate);
    const recordStats = await this.customRepository.getRecordStatistics(fromDate, toDate);

    return {
      period: {
        from: fromDate.toISOString(),
        to: toDate.toISOString()
      },
      events: eventStats,
      records: recordStats,
      externalService: {
        connected: this.externalService.isConnected(),
        health: this.externalService.isConnected() 
          ? await this.externalService.getServiceHealth()
          : null
      }
    };
  }

  /**
   * Performs health check
   * @returns {Promise<Object>} - Health status
   */
  async healthCheck() {
    const health = {
      service: 'IntegrationService',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      components: {}
    };

    // Check event repository
    try {
      const pendingEvents = await this.eventRepository.getPendingEvents(1);
      health.components.eventRepository = {
        status: 'healthy',
        pendingEvents: pendingEvents.length
      };
    } catch (error) {
      health.components.eventRepository = {
        status: 'unhealthy',
        error: error.message
      };
      health.status = 'unhealthy';
    }

    // Check custom repository
    try {
      const recordCount = await this.customRepository.getRecordCount();
      health.components.customRepository = {
        status: 'healthy',
        recordCount
      };
    } catch (error) {
      health.components.customRepository = {
        status: 'unhealthy',
        error: error.message
      };
      health.status = 'unhealthy';
    }

    // Check external service
    if (this.externalService.isConnected()) {
      try {
        const serviceHealth = await this.externalService.getServiceHealth();
        health.components.externalService = {
          status: serviceHealth.status || 'healthy',
          details: serviceHealth
        };
      } catch (error) {
        health.components.externalService = {
          status: 'unhealthy',
          error: error.message
        };
        health.status = 'degraded';
      }
    } else {
      health.components.externalService = {
        status: 'disconnected',
        message: 'External service not connected'
      };
    }

    return health;
  }
}

module.exports = IntegrationService;