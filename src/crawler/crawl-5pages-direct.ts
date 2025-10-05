import { chromium, Browser, Page } from 'playwright';
import { DatabaseService } from '../database/DatabaseService';

interface WelfareProgram {
  program_name: string;
  program_content: string;
  responsible_dept: string;
  support_cycle: string;
  provision_type: string;
  contact_info: string;
}

// URL 직접 접근 방식의 간단한 크롤러
class DirectURLCrawler {
  private baseUrl = 'https://www.bokjiro.go.kr';
  private browser: Browser | null = null;
  private page: Page | null = null;

  async crawlPages(maxPages: number = 5): Promise<WelfareProgram[]> {
    console.log(`🎭 ${maxPages}페이지 직접 크롤링 시작...`);
    
    try {
      await this.initBrowser();
      
      const allPrograms: WelfareProgram[] = [];

      for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
        console.log(`\n📄 === 페이지 ${pageNum} ===`);

        // URL에 pageIndex 파라미터 직접 추가
        const pageUrl = `${this.baseUrl}/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do?pageIndex=${pageNum}`;
        console.log(`🔗 ${pageUrl}`);
        
        await this.page!.goto(pageUrl, { 
          waitUntil: 'domcontentloaded',
          timeout: 30000 
        });
        
        await this.page!.waitForTimeout(4000); // JavaScript 렌더링 대기

        const programs = await this.extractPrograms();
        
        console.log(`✅ ${programs.length}개 추출`);
        
        if (programs.length === 0) {
          console.log(`⚠️ 페이지 ${pageNum}에서 데이터 없음`);
          break;
        }
        
        allPrograms.push(...programs);
      }

      console.log(`\n📊 총 ${allPrograms.length}개 수집 완료`);
      return allPrograms;

    } finally {
      await this.closeBrowser();
    }
  }

  private async initBrowser(): Promise<void> {
    this.browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox']
    });
    this.page = await this.browser.newPage();
  }

  private async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
    }
  }

  private async extractPrograms(): Promise<WelfareProgram[]> {
    const programs: WelfareProgram[] = [];
    const cardCount = await this.page!.locator('.card').count();
    
    for (let i = 0; i < cardCount; i++) {
      const card = this.page!.locator('.card').nth(i);
      const text = await card.textContent() || '';
      
      if (text.length < 10) continue;

      // 제목 추출
      let name = '';
      const lines = text.split('\n').filter(l => l.trim().length > 3);
      for (const line of lines) {
        if (!line.includes('찜하기') && !line.includes('자세히') && line.length > 3) {
          name = line.trim();
          break;
        }
      }

      if (!name) continue;

      const deptMatch = text.match(/담당부처\s*([^지원주기제공유형문의처자세히]+)/);
      const cycleMatch = text.match(/지원주기\s*([^제공유형문의처자세히]+)/);
      const typeMatch = text.match(/제공유형\s*([^문의처자세히]+)/);
      const contactMatch = text.match(/문의처\s*([^자세히]+)/);

      programs.push({
        program_name: name,
        program_content: name, // 간단히 제목 사용
        responsible_dept: deptMatch ? deptMatch[1].trim() : '미상',
        support_cycle: cycleMatch ? cycleMatch[1].trim() : '미상',
        provision_type: typeMatch ? typeMatch[1].trim() : '미상',
        contact_info: contactMatch ? contactMatch[1].trim() : '미상'
      });
    }

    return programs;
  }

  async saveToDB(programs: WelfareProgram[]): Promise<void> {
    console.log('\n💾 DB 저장 시작...');
    
    const db = await DatabaseService.getDatabase();
    
    // 중복 제거
    const unique = new Map();
    programs.forEach(p => unique.set(p.program_name, p));
    
    console.log(`🔄 ${programs.length}개 → ${unique.size}개 (중복 제거)`);
    
    await db.run('DELETE FROM welfare_programs');
    
    let saved = 0;
    for (const p of unique.values()) {
      await db.run(
        'INSERT INTO welfare_programs (program_name, program_content, responsible_dept, support_cycle, provision_type, contact_info) VALUES (?, ?, ?, ?, ?, ?)',
        [p.program_name, p.program_content, p.responsible_dept, p.support_cycle, p.provision_type, p.contact_info]
      );
      saved++;
    }

    console.log(`✅ ${saved}개 저장 완료`);
  }
}

async function main() {
  const crawler = new DirectURLCrawler();
  const programs = await crawler.crawlPages(5);
  await crawler.saveToDB(programs);
  console.log('\n✅ 완료!');
}

main();
