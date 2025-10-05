import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

export async function initializeDatabase() {
  const dbPath = path.join(process.cwd(), 'welfare.db');
  
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // 복지 제도 테이블 생성
  await db.exec(`
    CREATE TABLE IF NOT EXISTS welfare_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_name TEXT NOT NULL,
      program_content TEXT NOT NULL,
      responsible_dept TEXT NOT NULL,
      support_cycle TEXT NOT NULL,
      provision_type TEXT NOT NULL,
      contact_info TEXT
    )
  `);

  console.log('✅ SQLite 데이터베이스 테이블 생성 완료');

  return db;
}
