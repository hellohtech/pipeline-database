require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');

// 1. Setup SQLite (Source)
const dbPath = path.resolve(__dirname, 'pipeline.db');
const sqliteDb = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to SQLite:', err.message);
        process.exit(1);
    }
    console.log('Connected to the SQLite database.');
});

// 2. Setup PostgreSQL (Destination)
const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

async function migrateData() {
    try {
        // Connect to PG
        const pgClient = await pgPool.connect();
        console.log('Connected to PostgreSQL database.');

        // Create table in PG
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS daily_reports (
                id SERIAL PRIMARY KEY,
                subsegmen TEXT NOT NULL,
                no_report TEXT,
                tanggal_laporan TEXT NOT NULL,
                tanggal_status TEXT NOT NULL,
                kp_from TEXT NOT NULL,
                kp_to TEXT NOT NULL,
                kp_from_val REAL,
                kp_to_val REAL,
                activity TEXT NOT NULL,
                volume REAL,
                satuan TEXT,
                pipe_no TEXT,
                heat_no TEXT,
                sub_kontraktor TEXT,
                keterangan TEXT,
                is_repair BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;
        await pgClient.query(createTableQuery);
        console.log('Table daily_reports created/verified in PostgreSQL.');

        // Read from SQLite
        sqliteDb.all('SELECT * FROM daily_reports', async (err, rows) => {
            if (err) {
                console.error('Error reading from SQLite:', err);
                return;
            }

            console.log(`Found ${rows.length} rows in SQLite. Migrating...`);

            // Insert into PG
            const insertQuery = `
                INSERT INTO daily_reports (
                    subsegmen, no_report, tanggal_laporan, tanggal_status,
                    kp_from, kp_to, kp_from_val, kp_to_val, activity,
                    volume, satuan, pipe_no, heat_no, sub_kontraktor,
                    keterangan, is_repair, created_at
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
                )
            `;

            let successCount = 0;
            let failCount = 0;

            for (const row of rows) {
                try {
                    await pgClient.query(insertQuery, [
                        row.subsegmen, row.no_report, row.tanggal_laporan, row.tanggal_status,
                        row.kp_from, row.kp_to, row.kp_from_val, row.kp_to_val, row.activity,
                        row.volume, row.satuan, row.pipe_no, row.heat_no, row.sub_kontraktor,
                        row.keterangan, row.is_repair === 1 || row.is_repair === true, row.created_at
                    ]);
                    successCount++;
                } catch (insertErr) {
                    console.error('Failed to insert row:', row.id, insertErr.message);
                    failCount++;
                }
            }

            console.log(`Migration Complete! Success: ${successCount}, Failed: ${failCount}`);
            
            // Clean up
            pgClient.release();
            await pgPool.end();
            sqliteDb.close();
            process.exit(0);
        });

    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrateData();
