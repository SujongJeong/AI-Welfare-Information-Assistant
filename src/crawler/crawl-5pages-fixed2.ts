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

class ImprovedCrawler {
  private baseUrl = 'https://www.bokjiro.go.kr';
  private browser: Browser | null = null;
  private page: Page | null = null;

  async crawlPages(maxPages: number = 5): Promise<WelfareProgram[]> {
    console.log(`🎭 ${maxPages}페이지 강화 크롤링 시작...`);
    
    try {
      await this.initBrowser();
      
      const allPrograms: WelfareProgram[] = [];

      for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
        console.log(`\n📄 === 페이지 ${pageNum} ===`);

        const pageUrl = `${this.baseUrl}/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do?pageIndex=${pageNum}`;
        console.log(`🔗 ${pageUrl}`);
        
        await this.page!.goto(pageUrl, { 
          waitUntil: 'networkidle',
          timeout: 40000 
        });
        
        console.log('⏳ 렌더링 대기 중...');
        await this.page!.waitForTimeout(5000);

        // 여러 선택자 시도
        const selectors = ['.card', '.list-item', '.welfare-item', '.program-item'];
        let programs: WelfareProgram[] = [];
        
        for (const selector of selectors) {
          const count = await this.page!.locator(selector).count();
          console.log(`🔍 ${selector}: ${count}개`);
          
          if (count > 0) {
            programs = await this.extractWithSelector(selector);
            if (programs.length > 0) {
              console.log(`✅ ${selector}로 ${programs.length}개 추출 성공`);
              break;
            }
          }
        }
        
        if (programs.length === 0) {
          console.log(`⚠️ 페이지 ${pageNum}에서 데이터 없음`);
        }
        
        allPrograms.push(...programs);
      }

      console.log(`\n📊 총 ${allPrograms.length}개 수집`);
      return allPrograms;

    } finally {
      await this.closeBrowser();
    }
  }

  private async extractWithSelector(selector: string): Promise<WelfareProgram[]> {
    const programs: WelfareProgram[] = [];
    const count = await this.page!.locator(selector).count();
    
    for (let i = 0; i < count; i++) {
      const element = this.page!.locator(selector).nth(i);
      const text = await element.textContent() || '';
      
      if (text.length < 20) continue;

      let name = '';
      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 3);
      
      for (const line of lines) {
        if (!line.includes('찜하기') && !line.includes('자세히') && 
            !line.includes('담당부처') && !line.includes('지원주기') &&
            line.length > 3 && line.length < 100) {
          name = line;
          break;
        }
      }

      if (!name) continue;

      const deptMatch = text.match(/담당부처\s*([^지원주기제공유형문의처자세히\n]{2,50})/);
      const cycleMatch = text.match(/지원주기\s*([^제공유형문의처자세히\n]{2,20})/);
      const typeMatch = text.match(/제공유형\s*([^문의처자세히\n]{2,30})/);
      const contactMatch = text.match(/문의처\s*([^자세히\n]{2,30})/);

      const program: WelfareProgram = {
        program_name: name,
        program_content: name,
        responsible_dept: deptMatch ? deptMatch[1].trim() : '미상',
        support_cycle: cycleMatch ? cycleMatch[1].trim() : '미상',
        provision_type: typeMatch ? typeMatch[1].trim() : '미상',
        contact_info: contactMatch ? contactMatch[1].trim() : '미상'
      };

      programs.push(program);
      console.log(`  ${i+1}. ${name.substring(0, 40)}...`);
    }

    return programs;
  }

  private async initBrowser(): Promise<void> {
    this.browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    await this.page.setViewportSize({ width: 1920, height: 1080 });
  }

  private async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async saveToDB(programs: WelfareProgram[]): Promise<void> {
    console.log('\n💾 DB 저장 시작...');
    
    const db = await DatabaseService.getDatabase();
    
    const unique = new Map();
    programs.forEach(p => {
      if (p.program_name.length > 3) {
        unique.set(p.program_name, p);
      }
    });
    
    console.log(`🔄 ${programs.length}개 → ${unique.size}개`);
    
    await db.run('DELETE FROM welfare_programs');
    
    let saved = 0;
    for (const p of unique.values()) {
      try {
        await db.run(
          'INSERT INTO welfare_programs (program_name, program_content, responsible_dept, support_cycle, provision_type, contact_info) VALUES (?, ?, ?, ?, ?, ?)',
          [p.program_name, p.program_content, p.responsible_dept, p.support_cycle, p.provision_type, p.contact_info]
        );
        saved++;
      } catch (e) {
        console.log(`저장 실패: ${p.program_name}`);
      }
    }

    console.log(`✅ ${saved}개 저장 완료!`);
  }
}

async function main() {
  const crawler = new ImprovedCrawler();
  const programs = await crawler.crawlPages(5);
  await crawler.saveToDB(programs);
  
  console.log('\n=== 수집 샘플 ===');
  programs.slice(0, 10).forEach((p, i) => {
    console.log(`${i+1}. ${p.program_name}`);
    console.log(`   ${p.responsible_dept} | ${p.support_cycle} | ${p.provision_type}`);
  });
}

main();
