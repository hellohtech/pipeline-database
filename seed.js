const db = require('./database');

setTimeout(() => {
    db.serialize(() => {
        const stmt = db.prepare(`
            INSERT INTO daily_reports (
                subsegmen, no_report, tanggal_laporan, tanggal_status, 
                kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, keterangan
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        // Stringing
        stmt.run("Subsegmen 2A", "RPT-001", "2026-08-10", "2026-08-10", "00+100", "00+148", 100, 148, "Stringing", 48, "M", "Test Stringing 1");
        stmt.run("Subsegmen 2A", "RPT-002", "2026-08-11", "2026-08-11", "00+148", "00+250", 148, 250, "Stringing", 102, "M", "Test Stringing 2");
        
        // Welding
        stmt.run("Subsegmen 2A", "RPT-003", "2026-08-12", "2026-08-12", "00+100", "00+124", 100, 124, "Welding", 24, "M", "Test Welding 1");
        
        // NDT
        stmt.run("Subsegmen 2A", "RPT-004", "2026-08-13", "2026-08-13", "00+100", "00+112", 100, 112, "NDT", 12, "M", "Test NDT");
        
        stmt.finalize();
        console.log("Mock data inserted successfully.");
    });
}, 1000);
