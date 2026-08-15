const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'pipeline.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run("ALTER TABLE daily_reports ADD COLUMN pipe_no TEXT", (err) => {
        if (!err) console.log("Added pipe_no");
    });
    db.run("ALTER TABLE daily_reports ADD COLUMN heat_no TEXT", (err) => {
        if (!err) console.log("Added heat_no");
    });
});

db.close();
