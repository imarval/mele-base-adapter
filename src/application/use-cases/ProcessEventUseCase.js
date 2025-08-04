/**
 * Process Event Use Case
 * Handles the processing of individual integration events
 */

class ProcessEventUseCase {
  constructor(integrationService, eventRepository, customRepository, logger) {
    this.integrationService = integrationService;
    this.eventRepository = eventRepository;
    this.customRepository = customRepository;
    this.logger = logger;
  }

  /**
   * Executes the process event use case
   * @param {IntegrationEvent} event - The event to process
   * @returns {Promise<ProcessingResult>} - Processing result
   */
  async execute(event) {
    try {
      this.logger.info('Executing process event use case', {
        eventId: event.eventId,
        eventType: event.eventType,
        entityType: event.entityType
      });

      // Check if event already exists
      const existingEvent = await this.eventRepository.getEventById(event.eventId);
      if (existingEvent && existingEvent.status === 'completed') {
        this.logger.info('Event already processed, skipping', {
          eventId: event.eventId,
          status: existingEvent.status
        });
        
        return {
          success: true,
          eventId: event.eventId,
          message: 'Event already processed',
          skipped: true
        };
      }

      // Save event if it doesn't exist
      if (!existingEvent) {
        await this.eventRepository.saveEvent(event);
        this.logger.debug('Event saved to repository', {
          eventId: event.eventId
        });
      }

      // Process the event through integration service
      const result = await this.integrationService.processEvent(event);

      this.logger.info('Process event use case completed', {
        eventId: event.eventId,
        success: result.isSuccess(),
        resultCode: result.resultCode,
        processingTimeMs: result.metrics?.processingTimeMs
      });

      return {
        success: result.isSuccess(),
        eventId: event.eventId,
        result: result.toJson(),
        message: result.message,
        skipped: false
      };

    } catch (error) {
      this.logger.error('Error in process event use case', {
        eventId: event.eventId,
        error: error.message,
        stack: error.stack
      });

      // Try to update event status to failed
      try {
        await this.eventRepository.updateEventStatus(event.eventId, 'failed', error.message);
      } catch (updateError) {
        this.logger.error('Failed to update event status after error', {
          eventId: event.eventId,
          updateError: updateError.message
        });
      }

      return {
        success: false,
        eventId: event.eventId,
        message: `Processing failed: ${error.message}`,
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack
        },
        skipped: false
      };
    }
  }

  /**
   * Validates the event before processing
   * @param {IntegrationEvent} event - The event to validate
   * @returns {Object} - Validation result
   */
  validateEvent(event) {
    if (!event) {
      return {
        isValid: false,
        errors: ['Event is required']
      };
    }

    return event.validate();
  }

  /**
   * Checks if event should be processed
   * @param {IntegrationEvent} event - The event to check
   * @returns {Promise<Object>} - Check result
   */
  async shouldProcessEvent(event) {
    try {
      // Check if event already exists and is completed
      const existingEvent = await this.eventRepository.getEventById(event.eventId);
      if (existingEvent && existingEvent.status === 'completed') {
        return {
          shouldProcess: false,
          reason: 'Event already processed'
        };
      }

      // Check if event is too old (optional business rule)
      const eventAge = Date.now() - event.timestamp.getTime();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      if (eventAge > maxAge) {
        return {
          shouldProcess: false,
          reason: 'Event is too old'
        };
      }

      return {
        shouldProcess: true,
        reason: 'Event ready for processing'
      };

    } catch (error) {
      this.logger.error('Error checking if event should be processed', {
        eventId: event.eventId,
        error: error.message
      });

      return {
        shouldProcess: true,
        reason: 'Error during check, defaulting to process'
      };
    }
  }
}

module.exports = ProcessEventUseCase;