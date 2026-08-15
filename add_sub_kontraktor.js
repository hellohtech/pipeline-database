const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'pipeline.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run("ALTER TABLE daily_reports ADD COLUMN sub_kontraktor TEXT", (err) => {
        if (err) {
            console.error("Column might already exist or error occurred:", err.message);
        } else {
            console.log("Column sub_kontraktor added successfully.");
        }
    });
});

db.close();
