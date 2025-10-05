"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WelfareService = void 0;
const openai_1 = __importDefault(require("openai"));
class WelfareService {
    constructor() {
        this.client = new openai_1.default({
            apiKey: 'ollama', // Ollama는 API 키가 필요없지만 필수 필드라서 더미값 사용
            baseURL: 'http://localhost:11434/v1' // Ollama 기본 포트
        });
    }
    async processQuestion(question) {
        try {
            // 1단계: 자연어를 SQL로 변환
            const sql = await this.generateSQL(question);
            console.log('Generated SQL:', sql);
            // 2단계: SQLite에서 SQL 실행
            const queryResult = await this.executeSQL(sql);
            // 3단계: 결과를 자연어로 변환
            const naturalResponse = await this.generateNaturalResponse(question, queryResult);
            return {
                response: naturalResponse,
                rowCount: queryResult.rowCount
            };
        }
        catch (error) {
            throw new Error(`복지 정보 처리 중 오류: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    async generateSQL(question) {
        const systemPrompt = `당신은 복지 데이터베이스 전문가입니다. 사용자의 자연어 질문을 SQLite SQL 쿼리로 변환해주세요.

데이터베이스 스키마:
- 테이블명: welfare_programs
- 컬럼:
  * program_name (복지명) - TEXT
  * program_content (복지내용) - TEXT  
  * responsible_dept (담당부처) - TEXT
  * support_cycle (지원주기) - TEXT
  * provision_type (제공유형) - TEXT - '현금', '현물', '서비스', '혼합'
  * contact_info (문의처) - TEXT

규칙:
1. SELECT 문만 사용 (INSERT, UPDATE, DELETE 금지)
2. LIKE 검색 시 UPPER() 함수 사용
3. 최대 20개 결과로 제한 (LIMIT 20)
4. 문자열은 작은따옴표 사용

예시:
질문: "아동 관련 복지 제도가 뭐가 있나요?"
SQL: SELECT program_name, program_content, responsible_dept, contact_info FROM welfare_programs WHERE UPPER(program_name) LIKE UPPER('%아동%') OR UPPER(program_content) LIKE UPPER('%아동%') LIMIT 20

질문: "보건복지부에서 하는 현금 지원은?"  
SQL: SELECT program_name, program_content, support_cycle, contact_info FROM welfare_programs WHERE responsible_dept = '보건복지부' AND provision_type = '현금' LIMIT 20

질문: "월 지원 복지 제도 알려주세요"
SQL: SELECT program_name, program_content, responsible_dept, contact_info FROM welfare_programs WHERE UPPER(support_cycle) LIKE UPPER('%월%') LIMIT 20

SQL만 반환하세요:`;
        const response = await this.client.chat.completions.create({
            model: 'mistral:latest', // 로컬 Mistral 7B 모델
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: question }
            ],
            temperature: 0.1,
            max_tokens: 500
        });
        const sql = response.choices[0]?.message?.content?.trim();
        if (!sql) {
            throw new Error('SQL 생성에 실패했습니다.');
        }
        return sql;
    }
    async executeSQL(sql) {
        console.log('SQL 실행:', sql);
        try {
            const { DatabaseService } = await Promise.resolve().then(() => __importStar(require('../database/DatabaseService')));
            const result = await DatabaseService.executeQuery(sql);
            return {
                data: result,
                rowCount: result.length
            };
        }
        catch (error) {
            console.error('데이터베이스 오류:', error);
            return {
                data: [],
                rowCount: 0
            };
        }
    }
    async generateNaturalResponse(question, queryResult) {
        const systemPrompt = `당신은 친절한 복지 상담사입니다. 사용자의 질문에 대한 데이터베이스 조회 결과를 바탕으로 자연스럽고 도움이 되는 답변을 작성해주세요.

답변 규칙:
1. 친근하고 이해하기 쉬운 언어 사용
2. 구체적인 복지 제도명과 내용 포함
3. 문의처 정보 제공
4. 결과가 없으면 대안 제안

데이터 형식:
- program_name: 복지 제도명
- program_content: 제도 내용
- responsible_dept: 담당 부처
- support_cycle: 지원 주기  
- provision_type: 제공 유형
- contact_info: 문의처`;
        const dataText = queryResult.rowCount > 0
            ? JSON.stringify(queryResult.data, null, 2)
            : '검색 결과가 없습니다.';
        const response = await this.client.chat.completions.create({
            model: 'mistral:latest', // 로컬 Mistral 7B 모델
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: `질문: ${question}\n\n조회 결과:\n${dataText}` }
            ],
            temperature: 0.7,
            max_tokens: 1000
        });
        return response.choices[0]?.message?.content?.trim() || '답변 생성에 실패했습니다.';
    }
}
exports.WelfareService = WelfareService;
