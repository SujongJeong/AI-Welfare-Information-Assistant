import cron from 'node-cron';
import { BokjiroCrawler } from '../crawler/bokjiro-crawler';

export class CrawlerScheduler {
  private crawler: BokjiroCrawler;
  private isRunning: boolean = false;

  constructor() {
    this.crawler = new BokjiroCrawler();
  }

  // 주기적 크롤링 시작
  start() {
    console.log('📅 크롤링 스케줄러 시작');

    // 매일 새벽 2시에 실행 (0 2 * * *)
    cron.schedule('0 2 * * *', async () => {
      await this.runScheduledCrawling();
    });

    // 개발용: 매 10분마다 실행 (테스트용)
    // cron.schedule('*/10 * * * *', async () => {
    //   await this.runScheduledCrawling();
    // });

    console.log('⏰ 크롤링 스케줄 등록 완료 (매일 새벽 2시)');
  }

  // 수동 크롤링 실행
  async runManualCrawling(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ 크롤링이 이미 실행 중입니다.');
      return;
    }

    await this.runScheduledCrawling();
  }

  private async runScheduledCrawling(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ 크롤링이 이미 실행 중입니다. 스킵합니다.');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      console.log(`🕐 [${startTime.toISOString()}] 정기 크롤링 시작`);
      
      // 1단계: 크롤링 실행
      const programs = await this.crawler.crawlWelfarePrograms();
      
      if (programs.length === 0) {
        console.log('⚠️ 크롤링된 데이터가 없습니다.');
        return;
      }

      // 2단계: 데이터베이스 업데이트
      await this.crawler.saveToDatabase(programs);
      
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      
      console.log(`✅ [${endTime.toISOString()}] 정기 크롤링 완료`);
      console.log(`📊 업데이트된 프로그램: ${programs.length}개`);
      console.log(`⏱️ 소요 시간: ${Math.round(duration / 1000)}초`);
      
    } catch (error) {
      console.error('❌ 정기 크롤링 실패:', error);
    } finally {
      this.isRunning = false;
    }
  }

  // 크롤링 상태 확인
  getStatus(): { isRunning: boolean, nextRun: string } {
    return {
      isRunning: this.isRunning,
      nextRun: '매일 새벽 2:00'
    };
  }
}
