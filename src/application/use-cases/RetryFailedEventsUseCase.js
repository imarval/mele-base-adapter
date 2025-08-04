/**
 * Retry Failed Events Use Case
 * Handles retrying failed integration events
 */

class RetryFailedEventsUseCase {
  constructor(integrationService, eventRepository, logger) {
    this.integrationService = integrationService;
    this.eventRepository = eventRepository;
    this.logger = logger;
  }

  /**
   * Executes the retry failed events use case
   * @param {Object} options - Retry options
   * @returns {Promise<Object>} - Retry results
   */
  async execute(options = {}) {
    const {
      maxRetries = 3,
      batchSize = 50,
      delayBetweenRetries = 1000
    } = options;

    try {
      this.logger.info('Executing retry failed events use case', {
        maxRetries,
        batchSize,
        delayBetweenRetries
      });

      // Get failed events that can be retried
      const failedEvents = await this.eventRepository.getFailedEvents(batchSize, maxRetries);

      if (failedEvents.length === 0) {
        this.logger.info('No failed events to retry');
        return {
          success: true,
          totalEvents: 0,
          processed: 0,
          successful: 0,
          failed: 0,
          skipped: 0,
          results: []
        };
      }

      this.logger.info('Found failed events to retry', {
        count: failedEvents.length
      });

      const results = {
        success: true,
        totalEvents: failedEvents.length,
        processed: 0,
        successful: 0,
        failed: 0,
        skipped: 0,
        results: []
      };

      // Process each failed event
      for (const event of failedEvents) {
        try {
          // Check if event can still be retried
          if (!event.canRetry(maxRetries)) {
            this.logger.warn('Event exceeded max retries, skipping', {
              eventId: event.eventId,
              retryCount: event.getRetryCount(),
              maxRetries
            });
            
            results.skipped++;
            results.results.push({
              eventId: event.eventId,
              success: false,
              skipped: true,
              reason: 'Exceeded max retries'
            });
            continue;
          }

          // Increment retry count
          event.incrementRetry();
          
          this.logger.info('Retrying failed event', {
            eventId: event.eventId,
            retryCount: event.getRetryCount(),
            maxRetries
          });

          // Add delay between retries if specified
          if (delayBetweenRetries > 0 && results.processed > 0) {
            await this._delay(delayBetweenRetries);
          }

          // Process the event
          const result = await this.integrationService.processEvent(event);
          
          results.processed++;
          
          if (result.isSuccess()) {
            results.successful++;
            results.results.push({
              eventId: event.eventId,
              success: true,
              skipped: false,
              result: result.toLogSummary()
            });
            
            this.logger.info('Event retry successful', {
              eventId: event.eventId,
              retryCount: event.getRetryCount()
            });
          } else {
            results.failed++;
            results.results.push({
              eventId: event.eventId,
              success: false,
              skipped: false,
              error: result.getErrorMessage(),
              result: result.toLogSummary()
            });
            
            this.logger.warn('Event retry failed', {
              eventId: event.eventId,
              retryCount: event.getRetryCount(),
              error: result.getErrorMessage()
            });
          }

        } catch (error) {
          results.processed++;
          results.failed++;
          
          this.logger.error('Error during event retry', {
            eventId: event.eventId,
            error: error.message,
            stack: error.stack
          });

          results.results.push({
            eventId: event.eventId,
            success: false,
            skipped: false,
            error: error.message
          });

          // Update event status to failed
          try {
            await this.eventRepository.updateEventStatus(event.eventId, 'failed', error.message);
          } catch (updateError) {
            this.logger.error('Failed to update event status after retry error', {
              eventId: event.eventId,
              updateError: updateError.message
            });
          }
        }
      }

      // Determine overall success
      results.success = results.failed === 0;

      this.logger.info('Retry failed events use case completed', {
        totalEvents: results.totalEvents,
        processed: results.processed,
        successful: results.successful,
        failed: results.failed,
        skipped: results.skipped,
        overallSuccess: results.success
      });

      return results;

    } catch (error) {
      this.logger.error('Error in retry failed events use case', {
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        totalEvents: 0,
        processed: 0,
        successful: 0,
        failed: 0,
        skipped: 0,
        results: [],
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack
        }
      };
    }
  }

  /**
   * Gets retry statistics
   * @returns {Promise<Object>} - Retry statistics
   */
  async getRetryStatistics() {
    try {
      const maxRetries = 3;
      const failedEvents = await this.eventRepository.getFailedEvents(1000, maxRetries);
      
      const stats = {
        totalFailedEvents: failedEvents.length,
        retryableEvents: 0,
        nonRetryableEvents: 0,
        byRetryCount: {}
      };

      failedEvents.forEach(event => {
        const retryCount = event.getRetryCount();
        
        if (event.canRetry(maxRetries)) {
          stats.retryableEvents++;
        } else {
          stats.nonRetryableEvents++;
        }

        if (!stats.byRetryCount[retryCount]) {
          stats.byRetryCount[retryCount] = 0;
        }
        stats.byRetryCount[retryCount]++;
      });

      return stats;

    } catch (error) {
      this.logger.error('Error getting retry statistics', {
        error: error.message
      });

      return {
        totalFailedEvents: 0,
        retryableEvents: 0,
        nonRetryableEvents: 0,
        byRetryCount: {},
        error: error.message
      };
    }
  }

  /**
   * Schedules automatic retry of failed events
   * @param {Object} schedule - Schedule configuration
   * @returns {Promise<Object>} - Schedule result
   */
  async scheduleAutoRetry(schedule = {}) {
    const {
      intervalMinutes = 30,
      maxRetries = 3,
      batchSize = 50
    } = schedule;

    try {
      this.logger.info('Scheduling automatic retry of failed events', {
        intervalMinutes,
        maxRetries,
        batchSize
      });

      // This would typically integrate with a job scheduler
      // For now, return configuration that can be used by external scheduler
      return {
        success: true,
        schedule: {
          intervalMinutes,
          maxRetries,
          batchSize,
          nextRun: new Date(Date.now() + intervalMinutes * 60 * 1000)
        },
        message: 'Auto-retry schedule configured (requires external scheduler)'
      };

    } catch (error) {
      this.logger.error('Error scheduling auto retry', {
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Cancels retry for specific events
   * @param {string[]} eventIds - Array of event IDs to cancel retry for
   * @returns {Promise<Object>} - Cancellation result
   */
  async cancelRetry(eventIds) {
    try {
      this.logger.info('Cancelling retry for events', {
        eventIds,
        count: eventIds.length
      });

      const results = {
        success: true,
        totalEvents: eventIds.length,
        cancelled: 0,
        notFound: 0,
        errors: []
      };

      for (const eventId of eventIds) {
        try {
          const event = await this.eventRepository.getEventById(eventId);
          if (!event) {
            results.notFound++;
            continue;
          }

          // Update event to mark it as permanently failed (no more retries)
          event.context.retryCount = 999; // Set high retry count to prevent further retries
          await this.eventRepository.updateEvent(event);

          results.cancelled++;
          
          this.logger.debug('Cancelled retry for event', {
            eventId
          });

        } catch (error) {
          results.errors.push({
            eventId,
            error: error.message
          });
          
          this.logger.error('Error cancelling retry for event', {
            eventId,
            error: error.message
          });
        }
      }

      results.success = results.errors.length === 0;

      this.logger.info('Retry cancellation completed', {
        totalEvents: results.totalEvents,
        cancelled: results.cancelled,
        notFound: results.notFound,
        errors: results.errors.length
      });

      return results;

    } catch (error) {
      this.logger.error('Error in cancel retry', {
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delays execution for specified milliseconds
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  async _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = RetryFailedEventsUseCase;