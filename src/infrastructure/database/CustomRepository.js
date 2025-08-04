/**
 * Custom Repository Implementation
 * SQLite-based implementation for custom record persistence
 */

const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

const ICustomRepository = require('../../domain/interfaces/ICustomRepository');
const { CustomRecord, RecordStatus } = require('../../domain/entities/CustomRecord');

class CustomRepository extends ICustomRepository {
  constructor(dbPath, logger) {
    super();
    this.dbPath = dbPath || path.join(process.cwd(), 'data', 'records.db');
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
      this.logger.info('Custom repository initialized', { dbPath: this.dbPath });

    } catch (error) {
      this.logger.error('Failed to initialize custom repository', {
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
      this.logger.info('Custom repository closed');
    }
  }

  /**
   * Creates a new record
   */
  async createRecord(record) {
    await this._ensureInitialized();

    try {
      const dbObject = record.toDbObject();
      
      const result = await this.db.run(`
        INSERT INTO records (
          externalId, entityType, data, metadata, status, version,
          createdAt, updatedAt, createdBy, updatedBy
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        dbObject.externalId,
        dbObject.entityType,
        dbObject.data,
        dbObject.metadata,
        dbObject.status,
        dbObject.version,
        dbObject.createdAt,
        dbObject.updatedAt,
        dbObject.createdBy,
        dbObject.updatedBy
      ]);

      // Update record with generated ID
      record.id = result.lastID;

      this.logger.debug('Record created', { 
        id: record.id,
        externalId: record.externalId,
        entityType: record.entityType
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to create record', {
        externalId: record.externalId,
        entityType: record.entityType,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Updates an existing record
   */
  async updateRecord(record) {
    await this._ensureInitialized();

    try {
      const dbObject = record.toDbObject();
      
      const result = await this.db.run(`
        UPDATE records SET 
          externalId = ?, entityType = ?, data = ?, metadata = ?,
          status = ?, version = ?, updatedAt = ?, updatedBy = ?
        WHERE id = ?
      `, [
        dbObject.externalId,
        dbObject.entityType,
        dbObject.data,
        dbObject.metadata,
        dbObject.status,
        dbObject.version,
        dbObject.updatedAt,
        dbObject.updatedBy,
        record.id
      ]);

      if (result.changes === 0) {
        throw new Error(`Record with ID ${record.id} not found`);
      }

      this.logger.debug('Record updated', { 
        id: record.id,
        externalId: record.externalId,
        version: record.version
      });

      return record;

    } catch (error) {
      this.logger.error('Failed to update record', {
        id: record.id,
        externalId: record.externalId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Deletes a record
   */
  async deleteRecord(id) {
    await this._ensureInitialized();

    try {
      const result = await this.db.run(
        'DELETE FROM records WHERE id = ?',
        [id]
      );

      const success = result.changes > 0;
      
      this.logger.debug('Record deletion attempted', { 
        id,
        success,
        changes: result.changes
      });

      return success;

    } catch (error) {
      this.logger.error('Failed to delete record', {
        id,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets a record by ID
   */
  async getRecordById(id) {
    await this._ensureInitialized();

    try {
      const row = await this.db.get(
        'SELECT * FROM records WHERE id = ?',
        [id]
      );

      return row ? CustomRecord.fromDbObject(row) : null;

    } catch (error) {
      this.logger.error('Failed to get record by ID', {
        id,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Gets a record by external ID
   */
  async getRecordByExternalId(externalId) {
    await this._ensureInitialized();

    try {
      const row = await this.db.get(
        'SELECT * FROM records WHERE externalId = ?',
        [externalId]
      );

      return row ? CustomRecord.fromDbObject(row) : null;

    } catch (error) {
      this.logger.error('Failed to get record by external ID', {
        externalId,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Gets records by entity type
   */
  async getRecordsByEntityType(entityType, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM records 
        WHERE entityType = ? 
        ORDER BY updatedAt DESC 
        LIMIT ? OFFSET ?
      `, [entityType, limit, offset]);

      return rows.map(row => CustomRecord.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get records by entity type', {
        entityType,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Gets records by status
   */
  async getRecordsByStatus(status, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM records 
        WHERE status = ? 
        ORDER BY updatedAt DESC 
        LIMIT ? OFFSET ?
      `, [status, limit, offset]);

      return rows.map(row => CustomRecord.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get records by status', {
        status,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Searches records by criteria
   */
  async searchRecords(criteria, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      let whereClause = 'WHERE 1=1';
      let params = [];

      // Build dynamic where clause
      if (criteria.entityType) {
        whereClause += ' AND entityType = ?';
        params.push(criteria.entityType);
      }

      if (criteria.status) {
        whereClause += ' AND status = ?';
        params.push(criteria.status);
      }

      if (criteria.createdBy) {
        whereClause += ' AND createdBy = ?';
        params.push(criteria.createdBy);
      }

      if (criteria.fromDate) {
        whereClause += ' AND createdAt >= ?';
        params.push(new Date(criteria.fromDate).toISOString());
      }

      if (criteria.toDate) {
        whereClause += ' AND createdAt <= ?';
        params.push(new Date(criteria.toDate).toISOString());
      }

      // Search in data fields (JSON search)
      if (criteria.dataFields) {
        for (const [field, value] of Object.entries(criteria.dataFields)) {
          whereClause += ` AND json_extract(data, '$.${field}') = ?`;
          params.push(value);
        }
      }

      // Text search in data
      if (criteria.searchText) {
        whereClause += ' AND data LIKE ?';
        params.push(`%${criteria.searchText}%`);
      }

      params.push(limit, offset);

      const rows = await this.db.all(`
        SELECT * FROM records 
        ${whereClause}
        ORDER BY updatedAt DESC 
        LIMIT ? OFFSET ?
      `, params);

      return rows.map(row => CustomRecord.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to search records', {
        criteria,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Upserts a record (create or update)
   */
  async upsertRecord(record, matchFields = ['externalId']) {
    await this._ensureInitialized();

    try {
      // Build match criteria
      let whereClause = matchFields.map(() => `${matchFields[0]} = ?`).join(' AND ');
      let matchValues = matchFields.map(field => record[field]);

      // For simplicity, assuming only externalId matching for now
      const existingRecord = await this.getRecordByExternalId(record.externalId);

      if (existingRecord) {
        // Update existing record
        record.id = existingRecord.id;
        record.version = existingRecord.version + 1;
        const updatedRecord = await this.updateRecord(record);
        
        return {
          record: updatedRecord,
          created: false
        };
      } else {
        // Create new record
        const createdRecord = await this.createRecord(record);
        
        return {
          record: createdRecord,
          created: true
        };
      }

    } catch (error) {
      this.logger.error('Failed to upsert record', {
        externalId: record.externalId,
        matchFields,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Gets records modified since a date
   */
  async getRecordsModifiedSince(since, entityType = null, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      let query = 'SELECT * FROM records WHERE updatedAt > ?';
      let params = [since.toISOString()];

      if (entityType) {
        query += ' AND entityType = ?';
        params.push(entityType);
      }

      query += ' ORDER BY updatedAt DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const rows = await this.db.all(query, params);

      return rows.map(row => CustomRecord.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get records modified since', {
        since,
        entityType,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Bulk creates records
   */
  async bulkCreateRecords(records) {
    await this._ensureInitialized();

    const createdRecords = [];
    const transaction = this.db.prepare(`
      INSERT INTO records (
        externalId, entityType, data, metadata, status, version,
        createdAt, updatedAt, createdBy, updatedBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      await this.db.exec('BEGIN TRANSACTION');

      for (const record of records) {
        try {
          const dbObject = record.toDbObject();
          const result = await transaction.run([
            dbObject.externalId,
            dbObject.entityType,
            dbObject.data,
            dbObject.metadata,
            dbObject.status,
            dbObject.version,
            dbObject.createdAt,
            dbObject.updatedAt,
            dbObject.createdBy,
            dbObject.updatedBy
          ]);
          
          record.id = result.lastID;
          createdRecords.push(record);

        } catch (error) {
          this.logger.error('Failed to create record in bulk', {
            externalId: record.externalId,
            error: error.message
          });
        }
      }

      await this.db.exec('COMMIT');
      
      this.logger.info('Bulk create completed', {
        total: records.length,
        created: createdRecords.length
      });

    } catch (error) {
      await this.db.exec('ROLLBACK');
      this.logger.error('Bulk create failed', {
        error: error.message
      });
    } finally {
      await transaction.finalize();
    }

    return createdRecords;
  }

  /**
   * Bulk updates records
   */
  async bulkUpdateRecords(records) {
    await this._ensureInitialized();

    const updatedRecords = [];
    const transaction = this.db.prepare(`
      UPDATE records SET 
        externalId = ?, entityType = ?, data = ?, metadata = ?,
        status = ?, version = ?, updatedAt = ?, updatedBy = ?
      WHERE id = ?
    `);

    try {
      await this.db.exec('BEGIN TRANSACTION');

      for (const record of records) {
        try {
          const dbObject = record.toDbObject();
          const result = await transaction.run([
            dbObject.externalId,
            dbObject.entityType,
            dbObject.data,
            dbObject.metadata,
            dbObject.status,
            dbObject.version,
            dbObject.updatedAt,
            dbObject.updatedBy,
            record.id
          ]);
          
          if (result.changes > 0) {
            updatedRecords.push(record);
          }

        } catch (error) {
          this.logger.error('Failed to update record in bulk', {
            id: record.id,
            externalId: record.externalId,
            error: error.message
          });
        }
      }

      await this.db.exec('COMMIT');
      
      this.logger.info('Bulk update completed', {
        total: records.length,
        updated: updatedRecords.length
      });

    } catch (error) {
      await this.db.exec('ROLLBACK');
      this.logger.error('Bulk update failed', {
        error: error.message
      });
    } finally {
      await transaction.finalize();
    }

    return updatedRecords;
  }

  /**
   * Bulk deletes records
   */
  async bulkDeleteRecords(ids) {
    await this._ensureInitialized();

    try {
      const placeholders = ids.map(() => '?').join(',');
      const result = await this.db.run(`
        DELETE FROM records WHERE id IN (${placeholders})
      `, ids);

      this.logger.info('Bulk delete completed', {
        requested: ids.length,
        deleted: result.changes
      });

      return result.changes;

    } catch (error) {
      this.logger.error('Failed to bulk delete records', {
        error: error.message
      });
      return 0;
    }
  }

  /**
   * Gets record count by criteria
   */
  async getRecordCount(criteria = {}) {
    await this._ensureInitialized();

    try {
      let whereClause = 'WHERE 1=1';
      let params = [];

      if (criteria.entityType) {
        whereClause += ' AND entityType = ?';
        params.push(criteria.entityType);
      }

      if (criteria.status) {
        whereClause += ' AND status = ?';
        params.push(criteria.status);
      }

      const result = await this.db.get(`
        SELECT COUNT(*) as count FROM records ${whereClause}
      `, params);

      return result.count;

    } catch (error) {
      this.logger.error('Failed to get record count', {
        criteria,
        error: error.message
      });
      return 0;
    }
  }

  /**
   * Gets records by tenant ID
   */
  async getRecordsByTenantId(tenantId, limit = 100, offset = 0) {
    await this._ensureInitialized();

    try {
      const rows = await this.db.all(`
        SELECT * FROM records 
        WHERE json_extract(metadata, '$.tenantId') = ?
        ORDER BY updatedAt DESC 
        LIMIT ? OFFSET ?
      `, [tenantId, limit, offset]);

      return rows.map(row => CustomRecord.fromDbObject(row));

    } catch (error) {
      this.logger.error('Failed to get records by tenant ID', {
        tenantId,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Archives old records
   */
  async archiveOldRecords(olderThan, statuses = ['inactive']) {
    await this._ensureInitialized();

    try {
      const placeholders = statuses.map(() => '?').join(',');
      const result = await this.db.run(`
        UPDATE records SET status = 'archived'
        WHERE updatedAt < ? 
        AND status IN (${placeholders})
      `, [olderThan.toISOString(), ...statuses]);

      this.logger.info('Old records archived', {
        count: result.changes,
        olderThan: olderThan.toISOString(),
        statuses
      });

      return result.changes;

    } catch (error) {
      this.logger.error('Failed to archive old records', {
        error: error.message
      });
      return 0;
    }
  }

  /**
   * Gets record statistics
   */
  async getRecordStatistics(fromDate, toDate) {
    await this._ensureInitialized();

    try {
      const stats = await this.db.get(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
          COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
          COUNT(CASE WHEN status = 'deleted' THEN 1 END) as deleted,
          COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived,
          AVG(version) as avgVersion
        FROM records 
        WHERE createdAt BETWEEN ? AND ?
      `, [fromDate.toISOString(), toDate.toISOString()]);

      // Get entity type breakdown
      const entityStats = await this.db.all(`
        SELECT 
          entityType,
          COUNT(*) as count,
          MAX(version) as maxVersion,
          AVG(version) as avgVersion
        FROM records 
        WHERE createdAt BETWEEN ? AND ?
        GROUP BY entityType
        ORDER BY count DESC
      `, [fromDate.toISOString(), toDate.toISOString()]);

      return {
        summary: {
          ...stats,
          avgVersion: Math.round(stats.avgVersion || 0)
        },
        byEntityType: entityStats
      };

    } catch (error) {
      this.logger.error('Failed to get record statistics', {
        error: error.message
      });
      return {
        summary: {},
        byEntityType: []
      };
    }
  }

  /**
   * Validates record data against schema
   */
  async validateRecord(record) {
    // Basic validation - can be extended with JSON schema validation
    const validation = record.validate();
    return validation;
  }

  /**
   * Checks if record exists by criteria
   */
  async recordExists(criteria) {
    await this._ensureInitialized();

    try {
      // Simple implementation for externalId
      if (criteria.externalId) {
        const record = await this.getRecordByExternalId(criteria.externalId);
        return !!record;
      }

      return false;

    } catch (error) {
      this.logger.error('Failed to check record existence', {
        criteria,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Gets unique values for a field
   */
  async getUniqueFieldValues(fieldName, entityType = null) {
    await this._ensureInitialized();

    try {
      let query = `SELECT DISTINCT json_extract(data, '$.${fieldName}') as value FROM records WHERE json_extract(data, '$.${fieldName}') IS NOT NULL`;
      let params = [];

      if (entityType) {
        query += ' AND entityType = ?';
        params.push(entityType);
      }

      query += ' ORDER BY value';

      const rows = await this.db.all(query, params);

      return rows.map(row => row.value);

    } catch (error) {
      this.logger.error('Failed to get unique field values', {
        fieldName,
        entityType,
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
      CREATE TABLE IF NOT EXISTS records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        externalId TEXT,
        entityType TEXT NOT NULL,
        data TEXT NOT NULL,
        metadata TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        version INTEGER NOT NULL DEFAULT 1,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        createdBy TEXT,
        updatedBy TEXT,
        UNIQUE(externalId)
      )
    `);

    // Create indexes for better query performance
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_records_externalId ON records(externalId)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_records_entityType ON records(entityType)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_records_status ON records(status)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_records_updatedAt ON records(updatedAt)
    `);
    
    await this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_records_createdAt ON records(createdAt)
    `);

    this.logger.debug('Database tables created/verified');
  }
}

module.exports = CustomRepository;