import sqlite3

conn = sqlite3.connect('D:/Google_AntiGravity/Database Pipeline/pipeline.db')
cursor = conn.cursor()
cursor.execute("SELECT DISTINCT kp_from FROM daily_reports WHERE kp_from != '-' LIMIT 20")
for row in cursor.fetchall():
    print(row[0])
