const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'pipeline.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run("DELETE FROM daily_reports", (err) => {
        if (err) {
            console.error("Error clearing database:", err);
        } else {
            console.log("All data has been successfully deleted from the database.");
            
            // Optionally, reset the auto-increment counter
            db.run("DELETE FROM sqlite_sequence WHERE name='daily_reports'", (err2) => {
                if (!err2) console.log("Auto-increment counter reset.");
            });
        }
    });
});

db.close();
