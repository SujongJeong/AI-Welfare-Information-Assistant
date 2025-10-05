import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

export class DatabaseService {
  private static db: Database | null = null;

  static async getDatabase(): Promise<Database> {
    if (!this.db) {
      const dbPath = path.join(process.cwd(), 'welfare.db');
      this.db = await open({
        filename: dbPath,
        driver: sqlite3.Database
      });
    }
    return this.db;
  }

  static async executeQuery(sql: string): Promise<any[]> {
    const db = await this.getDatabase();
    
    try {
      // 간단한 보안 검증 (SELECT만 허용)
      if (!sql.trim().toUpperCase().startsWith('SELECT')) {
        throw new Error('SELECT 쿼리만 허용됩니다.');
      }

      // SQLite 호환 쿼리로 변환 (오라클 문법 제거)
      let sqliteQuery = sql
        .replace(/ROWNUM\s*<=\s*\d+/gi, 'LIMIT 20')  // ROWNUM을 LIMIT으로
        .replace(/VARCHAR2\(\d+\)/gi, 'TEXT')        // VARCHAR2를 TEXT로
        .replace(/CLOB/gi, 'TEXT')                   // CLOB을 TEXT로
        .replace(/SYSDATE/gi, 'CURRENT_TIMESTAMP')   // SYSDATE를 CURRENT_TIMESTAMP로
        .replace(/DUAL/gi, '')                       // DUAL 테이블 제거
        .replace(/\bAND\s+ROWNUM\s*<=\s*\d+/gi, '')  // AND ROWNUM 조건 제거
        .replace(/WHERE\s+ROWNUM\s*<=\s*\d+\s+AND/gi, 'WHERE') // WHERE ROWNUM AND 패턴 정리
        .replace(/LIMIT\s+\d+\s+LIMIT\s+\d+/gi, 'LIMIT 20'); // 중복 LIMIT 제거
      
      // LIMIT이 없으면 추가
      if (!sqliteQuery.toUpperCase().includes('LIMIT')) {
        sqliteQuery += ' LIMIT 20';
      }

      console.log('실행 쿼리:', sqliteQuery);
      const result = await db.all(sqliteQuery);
      return result;

    } catch (error) {
      console.error('데이터베이스 오류:', error);
      throw error;
    }
  }

  // Prepared Statement를 사용한 안전한 쿼리 실행
  static async executeQueryWithParams(sql: string, params: any[]): Promise<any[]> {
    const db = await this.getDatabase();
    
    try {
      // 간단한 보안 검증 (SELECT만 허용)
      if (!sql.trim().toUpperCase().startsWith('SELECT')) {
        throw new Error('SELECT 쿼리만 허용됩니다.');
      }

      console.log('실행 쿼리 (Prepared):', sql.substring(0, 200) + '...');
      console.log('파라미터 개수:', params.length);
      
      const result = await db.all(sql, params);
      return result;

    } catch (error) {
      console.error('데이터베이스 오류:', error);
      throw error;
    }
  }
}
