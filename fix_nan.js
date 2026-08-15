const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'pipeline.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Replace 'nan' with '-' or empty string in KP columns
    db.run(`UPDATE daily_reports SET kp_from = '-' WHERE kp_from = 'nan'`);
    db.run(`UPDATE daily_reports SET kp_to = '-' WHERE kp_to = 'nan'`);
    db.run(`UPDATE daily_reports SET no_report = '-' WHERE no_report = 'nan'`);
    db.run(`UPDATE daily_reports SET keterangan = '-' WHERE keterangan = 'nan'`);
    
    console.log("Database cleaned up successfully!");
});

db.close();
