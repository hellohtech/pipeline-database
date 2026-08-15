import pandas as pd
file_path = 'D:/Google_AntiGravity/Database Pipeline/PIPEBOOK_13 AGUSTUS 2026.xlsx'
try:
    xl = pd.ExcelFile(file_path)
    df = xl.parse('WELDING', nrows=20, header=None)
    for i, row in df.iterrows():
        if row.notna().any():
            print(f"Row {i}:", row[row.notna()].tolist())
except Exception as e:
    print(f"Error: {e}")
