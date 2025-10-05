"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const WelfareService_1 = require("./services/WelfareService");
const init_sqlite_1 = require("./database/init-sqlite");
// 환경변수는 현재 사용하지 않음
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
// 미들웨어
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.static('public'));
// 복지 서비스 초기화
const welfareService = new WelfareService_1.WelfareService();
// 라우트
app.post('/api/query', async (req, res) => {
    try {
        const { question } = req.body;
        if (!question) {
            return res.status(400).json({ error: '질문을 입력해주세요.' });
        }
        console.log('User question:', question);
        // LLM을 통해 자연어를 SQL로 변환하고 실행
        const result = await welfareService.processQuestion(question);
        res.json({
            success: true,
            response: result.response
        });
    }
    catch (error) {
        console.error('Query error:', error);
        res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : '서버 오류가 발생했습니다.'
        });
    }
});
// 헬스 체크
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
// 기본 라우트
app.get('/', (req, res) => {
    res.sendFile('index.html', { root: 'public' });
});
async function startServer() {
    try {
        // 데이터베이스 초기화
        await (0, init_sqlite_1.initializeDatabase)();
        app.listen(port, () => {
            console.log(`🚀 복지 LLM 에이전트 서버가 포트 ${port}에서 실행 중입니다.`);
            console.log(`📱 웹 인터페이스: http://localhost:${port}`);
            console.log(`🔗 API 엔드포인트: http://localhost:${port}/api/query`);
            console.log(`🗄️ SQLite 데이터베이스: welfare.db`);
        });
    }
    catch (error) {
        console.error('서버 시작 실패:', error);
        process.exit(1);
    }
}
startServer();
