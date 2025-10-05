"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDatabase = initializeDatabase;
const sqlite3_1 = __importDefault(require("sqlite3"));
const sqlite_1 = require("sqlite");
const path_1 = __importDefault(require("path"));
async function initializeDatabase() {
    const dbPath = path_1.default.join(process.cwd(), 'welfare.db');
    const db = await (0, sqlite_1.open)({
        filename: dbPath,
        driver: sqlite3_1.default.Database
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
