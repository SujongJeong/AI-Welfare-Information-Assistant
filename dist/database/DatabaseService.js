"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const sqlite3_1 = __importDefault(require("sqlite3"));
const sqlite_1 = require("sqlite");
const path_1 = __importDefault(require("path"));
class DatabaseService {
    static async getDatabase() {
        if (!this.db) {
            const dbPath = path_1.default.join(process.cwd(), 'welfare.db');
            this.db = await (0, sqlite_1.open)({
                filename: dbPath,
                driver: sqlite3_1.default.Database
            });
        }
        return this.db;
    }
    static async executeQuery(sql) {
        const db = await this.getDatabase();
        try {
            // 간단한 보안 검증 (SELECT만 허용)
            if (!sql.trim().toUpperCase().startsWith('SELECT')) {
                throw new Error('SELECT 쿼리만 허용됩니다.');
            }
            // SQLite 호환 쿼리로 변환 (오라클 문법 제거)
            let sqliteQuery = sql
                .replace(/ROWNUM\s*<=\s*\d+/gi, 'LIMIT 20') // ROWNUM을 LIMIT으로
                .replace(/VARCHAR2\(\d+\)/gi, 'TEXT') // VARCHAR2를 TEXT로
                .replace(/CLOB/gi, 'TEXT') // CLOB을 TEXT로
                .replace(/SYSDATE/gi, 'CURRENT_TIMESTAMP') // SYSDATE를 CURRENT_TIMESTAMP로
                .replace(/DUAL/gi, '') // DUAL 테이블 제거
                .replace(/\bAND\s+ROWNUM\s*<=\s*\d+/gi, '') // AND ROWNUM 조건 제거
                .replace(/WHERE\s+ROWNUM\s*<=\s*\d+\s+AND/gi, 'WHERE') // WHERE ROWNUM AND 패턴 정리
                .replace(/LIMIT\s+\d+\s+LIMIT\s+\d+/gi, 'LIMIT 20'); // 중복 LIMIT 제거
            // LIMIT이 없으면 추가
            if (!sqliteQuery.toUpperCase().includes('LIMIT')) {
                sqliteQuery += ' LIMIT 20';
            }
            console.log('실행 쿼리:', sqliteQuery);
            const result = await db.all(sqliteQuery);
            return result;
        }
        catch (error) {
            console.error('데이터베이스 오류:', error);
            throw error;
        }
    }
}
exports.DatabaseService = DatabaseService;
DatabaseService.db = null;
