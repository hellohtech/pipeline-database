import sqlite3

conn = sqlite3.connect('D:/Google_AntiGravity/Database Pipeline/pipeline.db')
cursor = conn.cursor()

# Update all records that were imported to Subsegmen 2C
cursor.execute("UPDATE daily_reports SET subsegmen = 'Subsegmen 2C'")
conn.commit()

print("All records updated to Subsegmen 2C")
conn.close()
