import pandas as pd
file_path = 'D:/Google_AntiGravity/Database Pipeline/PIPEBOOK_13 AGUSTUS 2026.xlsx'
try:
    xl = pd.ExcelFile(file_path)
    for sheet in ['STRINGING', 'WELDING', 'NDT']:
        if sheet in xl.sheet_names:
            print(f"\n--- Sheet: {sheet} ---")
            df = xl.parse(sheet, header=4, nrows=5) # Often pipebooks have multiple header rows
            print("Columns:")
            print(df.columns.tolist())
            print("\nFirst row:")
            print(df.head(1).to_string())
except Exception as e:
    print(f"Error: {e}")
