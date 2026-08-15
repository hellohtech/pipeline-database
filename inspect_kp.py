import sqlite3

conn = sqlite3.connect('D:/Google_AntiGravity/Database Pipeline/pipeline.db')
cursor = conn.cursor()
cursor.execute("SELECT kp_from, kp_from_val FROM daily_reports LIMIT 10")
for row in cursor.fetchall():
    print(row)
