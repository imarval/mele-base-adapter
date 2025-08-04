/**
 * Event Repository Implementation
 * SQLite-based implementation for event persistence
 */

const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

const IEventRepository = require('../../domain/interfaces/IEventRepository');
const { IntegrationEvent, EventStatus } = require('../../domain/entities/IntegrationEvent');

class EventRepository extends IEventRepository {
  constructor(dbPath, logger) {
    super();
    this.dbPath = dbPath || path.join(process.cwd(), 'data', 'events.db');
    this.logger = logger;
    this.db = null;
    this.isInitialized = false;
  }

  /**
   * Initializes the database connection and creates tables
   */
  async initialize() {
    try {
      // Ensure directory exists
      const dbDir = path.dirname(this.dbPath);
      const fs = require('fs');
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Open database connection
      this.db = await open({
        filename: this.dbPath,
        driver: sqlite3.Database
      });

      // Enable WAL mode for better concurrency
      await this.db.exec('PRAGMA journal_mode = WAL');
      await this.db.exec('PRAGMA synchronous = NORMAL');
      await this.db.exec('PRAGMA cache_size = 1000');
      await this.db.exec('PRAGMA temp_store = memory');

      // Create tables
      await this._createTables();
      
      this.isInitialized = true;
      this.logger.info('Event repository initialized', { dbPath: this.dbPath });

    } catch (error) {
      this.logger.error('Failed to initialize event repository', {
        error: error.message,
        dbPath: this.dbPath
      });
      throw error;
    }
  }

  /**
   * Closes the database connection
   */
  async close() {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
      this.logger.info('Event repository closed');
    }
  }

  /**
   * Saves an integration event
   */
  async saveEvent(event) {
    await this._ensureInitialized();

    try {
      const dbObject = event.toDbObject();
      
      const result = await this.db.run(`
        INSERT OR REPLACE INTO events (
          eventId, eventType, entityType, timestamp, sourceSystem, 
          payload, context, status, errorMessage, processedAt, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        dbObject.eventId,
        dbObject.eventType,
        dbObject.entityType,
        dbObject.timestamp,
        dbObject.sourceSystem,
        dbObject.payload,
        dbObject.context,
        dbObject.status,
        dbObject.errorMessage,
        dbObject.processedAt,
        dbObject.createdAt
      ]);

      this.logger.debug('Event saved', { 
        eventId: event.eventId,
        rowId: result.lastID 
      });

      return true;

    } catch (error) {
      this.logger.error('Failed to save event', {
        eventId: event.eventId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets an event by its ID
   */
  async getEventById(eventId) {
    await this._ensureInitialized();

    try {
      const row = await this.db.get(
        'SELECT * FROM events WHERE eventId = ?',
        [eventId]
      );

      return row ? IntegrationEvent.fromDbObject(row) : null;

    } catch (error) {
      this.logger.error('Failed to get event by ID', {
        eventId,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Gets events by entity type
   */
  async getEventsByEntityType(entityType, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE entityType = ? 
        ORDER BY createdAt DESC 
        LIMIT ? OFFSET ?
      `, [entityType, limit, offset]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get events by entity type', {
        entityType,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Gets events by status
   */
  async getEventsByStatus(status, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE status = ? 
        ORDER BY createdAt ASC 
        LIMIT ? OFFSET ?
      `, [status, limit, offset]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get events by status', {
        status,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Gets pending events (not processed)
   */
  async getPendingEvents(limit = 100) {
    return this.getEventsByStatus(EventStatus.PENDING, limit, 0);
  }

  /**
   * Gets failed events
   */
  async getFailedEvents(limit = 100, maxRetries = 3) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE status = ? 
        AND (
          context IS NULL 
          OR json_extract(context, '$.retryCount') < ?
        )
        ORDER BY createdAt ASC 
        LIMIT ?
      `, [EventStatus.FAILED, maxRetries, limit]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get failed events', {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Updates an event
   */
  async updateEvent(event) {
    await this._ensureInitialized();

    try {
      const dbObject = event.toDbObject();
      
      const result = await this.db.run(`
        UPDATE events SET 
          eventType = ?, entityType = ?, timestamp = ?, sourceSystem = ?,
          payload = ?, context = ?, status = ?, errorMessage = ?, 
          processedAt = ?, createdAt = ?
        WHERE eventId = ?
      `, [
        dbObject.eventType,
        dbObject.entityType,
        dbObject.timestamp,
        dbObject.sourceSystem,
        dbObject.payload,
        dbObject.context,
        dbObject.status,
        dbObject.errorMessage,
        dbObject.processedAt,
        dbObject.createdAt,
        dbObject.eventId
      ]);

      this.logger.debug('Event updated', { 
        eventId: event.eventId,
        changes: result.changes 
      });

      return result.changes > 0;

    } catch (error) {
      this.logger.error('Failed to update event', {
        eventId: event.eventId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Updates event status
   */
  async updateEventStatus(eventId, status, errorMessage = null) {
    await this._ensureInitialized();

    try {
      const processedAt = (status === EventStatus.COMPLETED || status === EventStatus.FAILED) 
        ? new Date().toISOString() 
        : null;

      const result = await this.db.run(`
        UPDATE events SET 
          status = ?, 
          errorMessage = ?, 
          processedAt = ?
        WHERE eventId = ?
      `, [status, errorMessage, processedAt, eventId]);

      this.logger.debug('Event status updated', { 
        eventId,
        status,
        changes: result.changes 
      });

      return result.changes > 0;

    } catch (error) {
      this.logger.error('Failed to update event status', {
        eventId,
        status,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Deletes old events
   */
  async deleteOldEvents(olderThan, statuses = ['completed']) {
    await this._ensureInitialized();

    try {
      const placeholders = statuses.map(() => '?').join(',');
      const result = await this.db.run(`
        DELETE FROM events 
        WHERE timestamp < ? 
        AND status IN (${placeholders})
      `, [olderThan.toISOString(), ...statuses]);

      this.logger.info('Old events deleted', { 
        count: result.changes,
        olderThan: olderThan.toISOString(),
        statuses
      });

      return result.changes;

    } catch (error) {
      this.logger.error('Failed to delete old events', {
        error: error.message
      });
      return 0;
    }
  }

  /**
   * Gets event statistics
   */
  async getEventStatistics(fromDate, toDate) {
    await this._ensureInitialized();

    try {
      const stats = await this.db.get(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
          COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
          COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
          COUNT(CASE WHEN status = 'retrying' THEN 1 END) as retrying,
          AVG(CASE 
            WHEN processedAt IS NOT NULL AND createdAt IS NOT NULL 
            THEN (julianday(processedAt) - julianday(createdAt)) * 86400000 
          END) as avgProcessingTimeMs
        FROM events 
        WHERE createdAt BETWEEN ? AND ?
      `, [fromDate.toISOString(), toDate.toISOString()]);

      // Get entity type breakdown
      const entityStats = await this.db.all(`
        SELECT 
          entityType,
          COUNT(*) as count,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as successful,
          COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
        FROM events 
        WHERE createdAt BETWEEN ? AND ?
        GROUP BY entityType
        ORDER BY count DESC
      `, [fromDate.toISOString(), toDate.toISOString()]);

      // Get hourly distribution
      const hourlyStats = await this.db.all(`
        SELECT 
          strftime('%H', createdAt) as hour,
          COUNT(*) as count
        FROM events 
        WHERE createdAt BETWEEN ? AND ?
        GROUP BY strftime('%H', createdAt)
        ORDER BY hour
      `, [fromDate.toISOString(), toDate.toISOString()]);

      return {
        summary: {
          ...stats,
          avgProcessingTimeMs: Math.round(stats.avgProcessingTimeMs || 0)
        },
        byEntityType: entityStats,
        byHour: hourlyStats
      };

    } catch (error) {
      this.logger.error('Failed to get event statistics', {
        error: error.message
      });
      return {
        summary: {},
        byEntityType: [],
        byHour: []
      };
    }
  }

  /**
   * Checks if an event exists
   */
  async eventExists(eventId) {
    await this._ensureInitialized();

    try {
      const result = await this.db.get(
        'SELECT 1 FROM events WHERE eventId = ?',
        [eventId]
      );

      return !!result;

    } catch (error) {
      this.logger.error('Failed to check event existence', {
        eventId,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets events in a date range
   */
  async getEventsInDateRange(fromDate, toDate, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE createdAt BETWEEN ? AND ?
        ORDER BY createdAt DESC 
        LIMIT ? OFFSET ?
      `, [fromDate.toISOString(), toDate.toISOString(), limit, offset]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get events in date range', {
        error: error.message
      });
      return [];
    }
  }

  /**
   * Bulk saves events
   */
  async bulkSaveEvents(events) {
    await this._ensureInitialized();

    let savedCount = 0;
    const transaction = this.db.prepare(`
      INSERT OR REPLACE INTO events (
        eventId, eventType, entityType, timestamp, sourceSystem, 
        payload, context, status, errorMessage, processedAt, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      await this.db.exec('BEGIN TRANSACTION');

      for (const event of events) {
        try {
          const dbObject = event.toDbObject();
          await transaction.run([
            dbObject.eventId,
            dbObject.eventType,
            dbObject.entityType,
            dbObject.timestamp,
            dbObject.sourceSystem,
            dbObject.payload,
            dbObject.context,
            dbObject.status,
            dbObject.errorMessage,
            dbObject.processedAt,
            dbObject.createdAt
          ]);
          savedCount++;
        } catch (error) {
          this.logger.error('Failed to save event in bulk', {
            eventId: event.eventId,
            error: error.message
          });
        }
      }

      await this.db.exec('COMMIT');
      
      this.logger.info('Bulk save completed', {
        total: events.length,
        saved: savedCount
      });

    } catch (error) {
      await this.db.exec('ROLLBACK');
      this.logger.error('Bulk save failed', {
        error: error.message
      });
    } finally {
      await transaction.finalize();
    }

    return savedCount;
  }

  /**
   * Gets events by correlation ID
   */
  async getEventsByCorrelationId(correlationId) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE json_extract(context, '$.header.correlationId') = ?
        ORDER BY createdAt ASC
      `, [correlationId]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get events by correlation ID', {
        correlationId,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Gets events by tenant ID
   */
  async getEventsByTenantId(tenantId, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM events 
        WHERE json_extract(context, '$.header.tenantId') = ?
        ORDER BY createdAt DESC 
        LIMIT ? OFFSET ?
      `, [tenantId, limit, offset]);

      return rows.map(row => IntegrationEvent.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get events by tenant ID', {
        tenantId,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Ensures the repository is initialized
   */
  async _ensureInitialized() {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }

  /**
   * Creates database tables
   */
  async _createTables() {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        eventId TEXT UNIQUE NOT NULL,
        eventType TEXT NOT NULL,
        entityType TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        sourceSystem TEXT,
        payload TEXT,
        context TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        errorMessage TEXT,
        processedAt TEXT,
        createdAt TEXT NOT NULL,
        UNIQUE(eventId)
      )
    `);

    // Create indexes for better query performance
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_events_eventId ON events(eventId)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_events_status ON events(status)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_events_entityType ON events(entityType)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_events_createdAt ON events(createdAt)
    `);

    this.logger.debug('Database tables created/verified');
  }
}

module.exports = EventRepository;