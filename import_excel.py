import pandas as pd
import sqlite3
from datetime import datetime

file_path = 'D:/Google_AntiGravity/Database Pipeline/PIPEBOOK_13 AGUSTUS 2026.xlsx'
db_path = 'D:/Google_AntiGravity/Database Pipeline/pipeline.db'

# Mapping sheet names to our DB activity names
sheets_to_import = {
    'STRINGING': 'Stringing',
    'WELDING': 'Welding',
    'NDT': 'NDT',
    'FJC': 'FJC',
    'HOLIDAY TEST': 'Holiday Test',
    'TRENCHING': 'Trenching',
    'LOWERING': 'Lowering',
    'BACKFILL': 'Backfilling',
    'TLB': 'TLB'
}

def format_kp(kp_val):
    try:
        val = float(str(kp_val).replace(',', '.'))
        km = int(val // 1000)
        m = int(val % 1000)
        return f"{km:02d}+{m:03d}"
    except (ValueError, TypeError):
        return str(kp_val)

def parse_kp_val(kp_val):
    try:
        return float(str(kp_val).replace(',', '.'))
    except (ValueError, TypeError):
        return 0.0

print("Connecting to database...")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

try:
    print(f"Reading Excel file: {file_path} (This might take a moment...)")
    xl = pd.ExcelFile(file_path)
    
    total_inserted = 0
    for sheet_name, activity in sheets_to_import.items():
        if sheet_name in xl.sheet_names:
            print(f"Processing sheet: {sheet_name} as {activity}...")
            # Pipebooks usually have headers down the page. Let's find the header row.
            df_raw = xl.parse(sheet_name, header=None)
            
            header_idx = -1
            for i, row in df_raw.iterrows():
                # Look for row containing NO REPORT or VOL
                row_str = ' '.join([str(x).upper() for x in row.tolist()])
                if 'NO REPORT' in row_str or 'VOL' in row_str or 'TANGGAL' in row_str or 'TANGAAL' in row_str:
                    header_idx = i
                    break
            
            if header_idx == -1:
                print(f"  Could not find header row for {sheet_name}, skipping.")
                continue
                
            # Now parse with correct header
            df = xl.parse(sheet_name, header=header_idx)
            
            # Normalize column names to uppercase and strip spaces
            df.columns = [str(c).upper().strip() for c in df.columns]
            
            # Find needed columns
            col_tanggal = next((c for c in df.columns if 'TANG' in c), None)
            col_kp_from = next((c for c in df.columns if 'KP FROM' in c or 'AWAL' in c), None)
            col_kp_to = next((c for c in df.columns if 'KP TO' in c or 'AKHIR' in c), None)
            col_report = next((c for c in df.columns if 'REPORT' in c), None)
            col_satuan = next((c for c in df.columns if 'SATUAN' in c), None)
            col_vol = next((c for c in df.columns if 'VOL' in c), None)
            col_ket = next((c for c in df.columns if 'KET' in c), None)
            
            inserted_for_sheet = 0
            for _, row in df.iterrows():
                # Skip empty rows
                if pd.isna(row[col_vol]) or row[col_vol] == 0:
                    continue
                    
                # Try parsing date
                tgl_val = row[col_tanggal] if col_tanggal else None
                if pd.isna(tgl_val):
                    continue
                    
                tgl_str = ""
                if isinstance(tgl_val, datetime):
                    tgl_str = tgl_val.strftime('%Y-%m-%d')
                else:
                    tgl_str = str(tgl_val)[:10] # best effort
                    
                kp_f_raw = row[col_kp_from] if col_kp_from else ""
                kp_t_raw = row[col_kp_to] if col_kp_to else ""
                
                # Assume Subsegmen 2B for now if not found, we could parse it from title but let's default
                subsegmen = "Subsegmen 2B" # Default assumption for this pipebook
                
                no_rep = str(row[col_report]) if col_report and not pd.isna(row[col_report]) else ""
                sat = str(row[col_satuan]) if col_satuan and not pd.isna(row[col_satuan]) else "M"
                vol = float(row[col_vol]) if not pd.isna(row[col_vol]) else 0
                ket = str(row[col_ket]) if col_ket and not pd.isna(row[col_ket]) else ""
                
                if vol > 0:
                    cursor.execute('''
                        INSERT INTO daily_reports (
                            subsegmen, no_report, tanggal_laporan, tanggal_status, 
                            kp_from, kp_to, kp_from_val, kp_to_val, activity, volume, satuan, keterangan
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ''', (
                        subsegmen, no_rep, tgl_str, tgl_str,
                        format_kp(kp_f_raw), format_kp(kp_t_raw),
                        parse_kp_val(kp_f_raw), parse_kp_val(kp_t_raw),
                        activity, vol, sat, ket
                    ))
                    inserted_for_sheet += 1
            
            print(f"  Imported {inserted_for_sheet} records for {activity}")
            total_inserted += inserted_for_sheet
            
    conn.commit()
    print(f"\nDone! Successfully imported a total of {total_inserted} records from Excel to database.")

except Exception as e:
    print(f"Error importing data: {e}")
finally:
    conn.close()
