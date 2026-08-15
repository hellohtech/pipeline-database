import pandas as pd
import sqlite3
import math
from datetime import datetime

# Database connection
db_path = 'D:/Google_AntiGravity/Database Pipeline/pipeline.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Read Excel file
excel_path = 'D:/Google_AntiGravity/Database Pipeline/PIPEBOOK_13 AGUSTUS 2026.xlsx'
df = pd.read_excel(excel_path, sheet_name='SIR', header=None, skiprows=17)

# Function to safely parse KP strings
def format_kp(kp, m):
    if pd.isna(kp) or pd.isna(m):
        return None
    try:
        km_val = str(int(float(kp)))
        m_val = float(m)
        m_str = str(m_val)
        if '.' not in m_str or m_str.endswith('.0'):
            m_str = str(int(m_val)).zfill(3)
        else:
            parts = m_str.split('.')
            m_str = parts[0].zfill(3) + '.' + parts[1]
        return f"{km_val}+{m_str}"
    except Exception:
        return None

def parse_kp_val(kp_str):
    if not kp_str:
        return None
    parts = str(kp_str).split('+')
    if len(parts) == 2:
        try:
            return float(parts[0]) * 1000 + float(parts[1])
        except ValueError:
            pass
    return None

def get_subsegmen(kp_val):
    if kp_val is None: return 'Subsegmen 2C'
    if kp_val >= 272514 and kp_val < 356846: return 'Subsegmen 2A'
    if kp_val >= 356846 and kp_val < 464548: return 'Subsegmen 2B'
    if kp_val >= 464548 and kp_val <= 538334: return 'Subsegmen 2C'
    return 'Subsegmen 2C'

imported_count = 0

for index, row in df.iterrows():
    try:
        # Check if the row is empty (based on KP From or Pipe No)
        if pd.isna(row[3]) or pd.isna(row[4]):
            continue
            
        kp_from_km = row[3]
        kp_from_m = row[4]
        # In SIR sheet, KP To KM is not provided, it uses the same KM as KP From
        kp_to_km = row[3]
        kp_to_m = row[5]
        
        kp_from_str = format_kp(kp_from_km, kp_from_m)
        kp_to_str = format_kp(kp_to_km, kp_to_m)
        
        if not kp_from_str or not kp_to_str:
            continue
            
        kp_from_val = parse_kp_val(kp_from_str)
        kp_to_val = parse_kp_val(kp_to_str)
        
        subsegmen = get_subsegmen(kp_from_val)
        
        pipe_no = str(row[6]) if pd.notna(row[6]) else ""
        heat_no = str(row[7]) if pd.notna(row[7]) else ""
        
        volume = float(row[8]) if not pd.isna(row[8]) else 0.0
        no_report = str(row[10]) if not pd.isna(row[10]) else ""
        
        date_val = row[11]
        tanggal_laporan = ""
        if pd.notna(date_val):
            try:
                # If it's a pandas timestamp
                if isinstance(date_val, pd.Timestamp) or hasattr(date_val, 'strftime'):
                    tanggal_laporan = date_val.strftime('%Y-%m-%d')
                else:
                    # Parse from string e.g. '1-Jun-26'
                    dt = datetime.strptime(str(date_val), '%d-%b-%y')
                    tanggal_laporan = dt.strftime('%Y-%m-%d')
            except Exception:
                pass
                
        sub_kontraktor = ""
        keterangan = str(row[12]) if not pd.isna(row[12]) else ""
        
        activity = "Stringing"
        satuan = "m"
        
        # Insert into DB
        query = """
            INSERT INTO daily_reports (
                subsegmen, no_report, tanggal_laporan, tanggal_status, 
                kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, is_repair
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """
        
        cursor.execute(query, [
            subsegmen, no_report, tanggal_laporan, "", 
            kp_from_str, kp_to_str, kp_from_val, kp_to_val, activity, volume, satuan, pipe_no, heat_no, sub_kontraktor, keterangan, 0
        ])
        
        imported_count += 1
        
    except Exception as e:
        print(f"Error at row {index}: {e}")

conn.commit()
conn.close()

print(f"Successfully imported {imported_count} Stringing records!")
