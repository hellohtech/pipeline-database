import pandas as pd
import json

file_path = 'D:/Google_AntiGravity/Database Pipeline/PIPEBOOK_13 AGUSTUS 2026.xlsx'
try:
    xl = pd.ExcelFile(file_path)
    print("Sheet names:", xl.sheet_names)
    for sheet in xl.sheet_names:
        print(f"\n--- Sheet: {sheet} ---")
        df = xl.parse(sheet, nrows=5)
        print("Columns:")
        print(df.columns.tolist())
        print("\nFirst 3 rows:")
        print(df.head(3).to_string())
except Exception as e:
    print(f"Error: {e}")
