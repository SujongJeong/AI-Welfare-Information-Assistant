import express, { Request, Response } from 'express';
import cors from 'cors';
import { WelfareService } from './services/WelfareService';
import { initializeDatabase } from './database/init-sqlite';
import { CrawlerScheduler } from './scheduler/crawler-scheduler';

// 환경변수는 현재 사용하지 않음

const app = express();
const port = process.env.PORT || 3000;

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 복지 서비스 초기화
const welfareService = new WelfareService();

// 크롤링 스케줄러 초기화
const crawlerScheduler = new CrawlerScheduler();

// 라우트
app.post('/api/query', async (req: Request, res: Response) => {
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

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '서버 오류가 발생했습니다.'
    });
  }
});

// 헬스 체크
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 크롤링 상태 확인
app.get('/api/crawler/status', (req: Request, res: Response) => {
  const status = crawlerScheduler.getStatus();
  res.json(status);
});

// 수동 크롤링 실행
app.post('/api/crawler/run', async (req: Request, res: Response) => {
  try {
    await crawlerScheduler.runManualCrawling();
    res.json({ success: true, message: '크롤링이 시작되었습니다.' });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : '크롤링 실행 실패' 
    });
  }
});

// 기본 라우트
app.get('/', (req: Request, res: Response) => {
  res.sendFile('index.html', { root: 'public' });
});

async function startServer() {
  try {
    // 데이터베이스 초기화
    await initializeDatabase();
    
    // 크롤링 스케줄러 시작
    crawlerScheduler.start();
    
    app.listen(port, () => {
      console.log(`🚀 복지 LLM 에이전트 서버가 포트 ${port}에서 실행 중입니다.`);
      console.log(`📱 웹 인터페이스: http://localhost:${port}`);
      console.log(`🔗 API 엔드포인트: http://localhost:${port}/api/query`);
      console.log(`🗄️ SQLite 데이터베이스: welfare.db`);
      console.log(`⏰ 자동 크롤링: 매일 새벽 2시`);
      console.log(`🔧 수동 크롤링: POST /api/crawler/run`);
    });
  } catch (error) {
    console.error('서버 시작 실패:', error);
    process.exit(1);
  }
}

startServer();
