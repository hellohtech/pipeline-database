const express = require('express');
const cors = require('cors');
const pool = require('./database');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static files from current directory
app.use(express.static(__dirname));

// API to get all reports
app.get('/api/reports', async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM daily_reports ORDER BY tanggal_laporan DESC");
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API to add a new report
app.post('/api/reports', async (req, res) => {
    const { 
        subsegmen, no_report, tanggal_laporan, tanggal_status, 
        kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, is_repair
    } = req.body;
    
    const repair_val = is_repair ? true : false;
    
    const insertData = async () => {
        const query = `
            INSERT INTO daily_reports (
                subsegmen, no_report, tanggal_laporan, tanggal_status, 
                kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, is_repair
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            RETURNING id
        `;
        
        try {
            const result = await pool.query(query, [
                subsegmen, no_report, tanggal_laporan, tanggal_status, 
                kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, repair_val
            ]);
            res.json({ id: result.rows[0].id, message: 'Report saved successfully' });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    };

    if (!repair_val && activity !== 'TLB') {
        const checkQuery = `
            SELECT id FROM daily_reports 
            WHERE activity = $1 AND is_repair = false
            AND kp_from_val < $2 AND kp_to_val > $3
        `;
        try {
            const result = await pool.query(checkQuery, [activity, kp_to_val, kp_from_val]);
            if (result.rows.length > 0) {
                return res.status(400).json({ error: `Gagal: Rentang KP ini sudah pernah dikerjakan untuk aktivitas ${activity}` });
            }
            await insertData();
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        await insertData();
    }
});

// API to delete a report
app.delete('/api/reports/:id', async (req, res) => {
    try {
        const result = await pool.query("DELETE FROM daily_reports WHERE id = $1", [req.params.id]);
        res.json({ message: 'Deleted successfully', changes: result.rowCount });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API to update a report
app.put('/api/reports/:id', async (req, res) => {
    const id = req.params.id;
    const { 
        subsegmen, no_report, tanggal_laporan, tanggal_status, 
        kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, is_repair
    } = req.body;
    
    const repair_val = is_repair ? true : false;
    
    const updateData = async () => {
        const query = `
            UPDATE daily_reports 
            SET subsegmen = $1, no_report = $2, tanggal_laporan = $3, tanggal_status = $4, 
                kp_from = $5, kp_to = $6, kp_from_val = $7, kp_to_val = $8, activity = $9, 
                volume = $10, satuan = $11, pipe_no = $12, heat_no = $13, sub_kontraktor = $14, keterangan = $15, is_repair = $16
            WHERE id = $17
        `;
        
        try {
            const result = await pool.query(query, [
                subsegmen, no_report, tanggal_laporan, tanggal_status, 
                kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, repair_val, id
            ]);
            res.json({ message: 'Updated successfully', changes: result.rowCount });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    };

    if (!repair_val && activity !== 'TLB') {
        const checkQuery = `
            SELECT id FROM daily_reports 
            WHERE activity = $1 AND is_repair = false AND id != $2
            AND kp_from_val < $3 AND kp_to_val > $4
        `;
        try {
            const result = await pool.query(checkQuery, [activity, id, kp_to_val, kp_from_val]);
            if (result.rows.length > 0) {
                return res.status(400).json({ error: `Gagal Update: Rentang KP ini sudah pernah dikerjakan untuk aktivitas ${activity}` });
            }
            await updateData();
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        await updateData();
    }
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

module.exports = app;
