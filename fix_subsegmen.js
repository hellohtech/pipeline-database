const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'pipeline.db');
const db = new sqlite3.Database(dbPath);

const getSubsegmen = (kpVal) => {
    if (kpVal >= 272514 && kpVal < 356846) return 'Subsegmen 2A';
    if (kpVal >= 356846 && kpVal < 464548) return 'Subsegmen 2B';
    if (kpVal >= 464548 && kpVal <= 538334) return 'Subsegmen 2C';
    return null; // fallback
};

db.serialize(() => {
    db.all("SELECT id, kp_from_val FROM daily_reports", (err, rows) => {
        if (err) throw err;
        
        let updatedCount = 0;
        
        // Disable auto-commit for performance if we could, but we will just run simple updates
        const stmt = db.prepare("UPDATE daily_reports SET subsegmen = ? WHERE id = ?");
        
        for (const row of rows) {
            const kpVal = row.kp_from_val;
            const correctSubsegmen = getSubsegmen(kpVal);
            
            if (correctSubsegmen) {
                stmt.run(correctSubsegmen, row.id);
                updatedCount++;
            }
        }
        
        stmt.finalize();
        console.log(`Successfully updated subsegmen for ${updatedCount} records based on their KP values.`);
    });
});

db.close();
