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

export class BokjiroCrawler {
  private baseUrl = 'https://www.bokjiro.go.kr';
  private browser: Browser | null = null;
  private page: Page | null = null;

  async crawlWelfarePrograms(): Promise<WelfareProgram[]> {
    console.log('🎭 스마트 증분 크롤링 시작...');
    
    try {
      // 1단계: 기존 DB 데이터 확인
      const existingPrograms = await this.getExistingProgramNames();
      console.log(`📋 기존 DB에 ${existingPrograms.size}개 복지 프로그램 존재`);


      // 2단계: 브라우저 시작
      await this.initBrowser();
      
      // 3단계: 복지 서비스 목록 페이지 접근
      const listUrl = `${this.baseUrl}/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do`;
      console.log('📋 목록 페이지 접근:', listUrl);
      
      await this.page!.goto(listUrl, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });
      
      console.log('✅ 페이지 로드 완료');

      // 4단계: JavaScript 렌더링 대기
      console.log('⏳ JavaScript 렌더링 대기 중...');
      await this.page!.waitForTimeout(3000);

      // 5단계: 겹침 감지 기반 스마트 크롤링
      const allPrograms = await this.crawlUntilOverlap(existingPrograms);
      
      console.log(`📊 총 ${allPrograms.length}개의 새로운 복지 프로그램 발견`);
      return allPrograms;

    } catch (error) {
      console.error('❌ 크롤링 오류:', error);
      throw error;
    } finally {
      await this.closeBrowser();
    }
  }

  private async initBrowser(): Promise<void> {
    console.log('🚀 브라우저 시작...');
    this.browser = await chromium.launch({ 
      headless: true, // false로 하면 브라우저 창이 보임
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    this.page = await this.browser.newPage();
    
    // 한국어 설정
    await this.page.setExtraHTTPHeaders({
      'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7'
    });
  }

  private async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      console.log('🔚 브라우저 종료');
    }
  }

  private async analyzePageStructure(): Promise<void> {
    console.log('=== Playwright 페이지 구조 분석 ===');
    
    // 페이지 제목 확인
    const title = await this.page!.title();
    console.log('페이지 제목:', title);

    // body 내용 확인
    const bodyText = await this.page!.textContent('body') || '';
    console.log('Body 텍스트 길이:', bodyText.length);
    
    if (bodyText.length < 200) {
      console.log('Body 내용 (전체):', bodyText);
    } else {
      console.log('Body 내용 (처음 300자):', bodyText.substring(0, 300));
    }

    // 주요 컨테이너 확인 (복지로 사이트 특화)
    const containers = [
      '.content', '.main-content', '.welfare-list', '.service-list',
      '#content', '#main', '.list-area', '.board-list', 'table',
      '.tbl', '.data-list', '.program-list', '.result-list',
      '.search-result', '.service-result', '.welfare-result',
      '.card', '.item-list', '.service-card', '.program-card',
      'ul', 'ol', '.list', '.grid'
    ];

    for (const selector of containers) {
      const elements = await this.page!.locator(selector).count();
      if (elements > 0) {
        console.log(`✓ 발견: ${selector} (${elements}개)`);
        
        // 첫 번째 요소의 텍스트 일부 확인
        const firstText = await this.page!.locator(selector).first().textContent();
        if (firstText && firstText.length > 10) {
          console.log(`  첫 번째 요소 텍스트: ${firstText.substring(0, 50)}...`);
        }
      }
    }

    // 테이블 구조 확인
    const tableCount = await this.page!.locator('table').count();
    console.log(`테이블 발견: ${tableCount}개`);
    
    for (let i = 0; i < Math.min(tableCount, 3); i++) {
      const table = this.page!.locator('table').nth(i);
      const headerCount = await table.locator('th').count();
      const rowCount = await table.locator('tr').count();
      
      console.log(`테이블 ${i + 1}: 헤더 ${headerCount}개, 행 ${rowCount}개`);
      
      if (headerCount > 0) {
        const headers = await table.locator('th').allTextContents();
        console.log(`  헤더: ${headers.join(', ')}`);
      }
    }

    // 리스트 아이템 확인
    const listSelectors = ['li', '.item', '.row', 'tr'];
    for (const selector of listSelectors) {
      const count = await this.page!.locator(selector).count();
      if (count > 5) {
        console.log(`리스트 아이템 ${selector}: ${count}개`);
      }
    }

    // 폼 확인
    const formCount = await this.page!.locator('form').count();
    if (formCount > 0) {
      console.log(`폼 발견: ${formCount}개`);
    }

    // 모든 div 클래스 확인 (복지 데이터가 div로 구성될 가능성)
    const allDivs = await this.page!.locator('div[class]').count();
    console.log(`클래스가 있는 div: ${allDivs}개`);

    // 클래스명에 'welfare', 'service', 'program' 포함된 요소 찾기
    const welfareKeywords = ['welfare', 'service', 'program', 'benefit', 'support'];
    for (const keyword of welfareKeywords) {
      const count = await this.page!.locator(`[class*="${keyword}"]`).count();
      if (count > 0) {
        console.log(`🎯 "${keyword}" 포함 요소: ${count}개`);
        
        // 첫 번째 요소의 텍스트 확인
        const firstText = await this.page!.locator(`[class*="${keyword}"]`).first().textContent();
        if (firstText && firstText.length > 10) {
          console.log(`  샘플 텍스트: ${firstText.substring(0, 100)}...`);
        }
      }
    }

    // 링크 확인 (복지 프로그램 상세 페이지 링크)
    const linkCount = await this.page!.locator('a[href]').count();
    console.log(`링크 발견: ${linkCount}개`);

    // 이미지 확인 (복지 프로그램 아이콘 등)
    const imgCount = await this.page!.locator('img').count();
    console.log(`이미지 발견: ${imgCount}개`);
  }

  private async extractWelfarePrograms(): Promise<WelfareProgram[]> {
    const programs: WelfareProgram[] = [];

    // 여러 가능한 선택자로 시도 (복지로 사이트는 .card 사용!)
    const possibleSelectors = [
      '.card', // 복지로 사이트의 주요 구조!
      'table tr:not(:first-child)', // 테이블 행 (헤더 제외)
      'tbody tr',
      '.welfare-item',
      '.service-item', 
      '.program-item',
      '.list-item',
      '.data-row',
      '.result-item'
    ];

    for (const selector of possibleSelectors) {
      const count = await this.page!.locator(selector).count();
      
      if (count > 0) {
        console.log(`📋 ${selector}로 ${count}개 항목 발견`);
        
        for (let i = 0; i < count; i++) {
          try {
            const program = await this.extractProgramFromElement(selector, i);
            if (program && program.program_name && program.program_name.length > 2) {
              programs.push(program);
            }
          } catch (error) {
            console.log(`항목 ${i} 추출 실패:`, error);
          }
        }

        if (programs.length > 0) {
          console.log(`✅ ${selector}에서 ${programs.length}개 프로그램 추출 성공`);
          break; // 성공적으로 추출했으면 중단
        }
      }
    }

    return programs;
  }

  private async extractProgramFromElement(selector: string, index: number): Promise<WelfareProgram | null> {
    const element = this.page!.locator(selector).nth(index);
    
    try {
      // 테이블 행인 경우
      const cellCount = await element.locator('td').count();
      if (cellCount >= 3) {
        const cells = element.locator('td');
        
        return {
          program_name: (await cells.nth(0).textContent())?.trim() || '제도명 미상',
          program_content: (await cells.nth(1).textContent())?.trim() || '내용 미상',
          responsible_dept: (await cells.nth(2).textContent())?.trim() || '부처 미상',
          support_cycle: cellCount > 3 ? (await cells.nth(3).textContent())?.trim() || '주기 미상' : '주기 미상',
          provision_type: cellCount > 4 ? (await cells.nth(4).textContent())?.trim() || '유형 미상' : '유형 미상',
          contact_info: cellCount > 5 ? (await cells.nth(5).textContent())?.trim() || '문의처 미상' : '문의처 미상'
        };
      }

      // 일반 요소인 경우
      const elementText = await element.textContent();
      if (!elementText || elementText.trim().length < 3) {
        return null;
      }

      // 제목 찾기
      let name = '';
      const titleSelectors = ['.name', '.title', '.program-name', 'h3', 'h4', 'h5', 'strong', 'b'];
      
      for (const titleSelector of titleSelectors) {
        const titleElement = element.locator(titleSelector).first();
        const titleCount = await titleElement.count();
        if (titleCount > 0) {
          name = (await titleElement.textContent())?.trim() || '';
          if (name.length > 2) break;
        }
      }

      // 제목이 없으면 전체 텍스트의 첫 줄 사용
      if (!name) {
        const lines = elementText.split('\n').filter(line => line.trim().length > 2);
        name = lines[0]?.trim() || '';
      }

      if (name && name.length > 2) {
        // 복지로 카드 구조 기반 정보 추출
        const fullText = elementText;
        
        // 정규식으로 구조화된 정보 추출 (더 정확한 매칭)
        const deptMatch = fullText.match(/담당부처\s*([가-힣\s\w]+?)(?=지원주기|제공유형|문의처|자세히|$)/);
        const cycleMatch = fullText.match(/지원주기\s*([가-힣\w\(\)]+?)(?=제공유형|문의처|자세히|$)/);
        const typeMatch = fullText.match(/제공유형\s*([가-힣\w\(\)]+?)(?=문의처|자세히|$)/);
        const contactMatch = fullText.match(/문의처\s*([0-9\-]+?)(?=자세히|$)/);
        
        // 설명 부분 추출 (제목 다음부터 담당부처 전까지)
        let content = '';
        const contentMatch = fullText.match(new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*([\\s\\S]*?)(?:담당부처|$)`));
        if (contentMatch && contentMatch[1]) {
          content = contentMatch[1].trim().substring(0, 200);
        }

        return {
          program_name: name,
          program_content: content || '내용 미상',
          responsible_dept: deptMatch ? deptMatch[1].trim() : '부처 미상',
          support_cycle: cycleMatch ? cycleMatch[1].trim() : '주기 미상',
          provision_type: typeMatch ? typeMatch[1].trim() : '유형 미상',
          contact_info: contactMatch ? contactMatch[1].trim() : '문의처 미상'
        };
      }

    } catch (error) {
      console.log(`요소 추출 중 오류:`, error);
    }

    return null;
  }

  async saveToDatabase(programs: WelfareProgram[]): Promise<void> {
    console.log('💾 데이터베이스 저장 시작...');
    
    try {
      const db = await DatabaseService.getDatabase();
      
      let newCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;

      for (const program of programs) {
        // 기존 데이터 확인 (복지명으로 중복 체크)
        const existing = await db.get(
          'SELECT id, program_content FROM welfare_programs WHERE program_name = ?',
          [program.program_name]
        );

        if (existing) {
          // 내용이 다르면 업데이트
          if (existing.program_content !== program.program_content) {
            await db.run(
              `UPDATE welfare_programs 
               SET program_content = ?, responsible_dept = ?, support_cycle = ?, 
                   provision_type = ?, contact_info = ?
               WHERE program_name = ?`,
              [
                program.program_content,
                program.responsible_dept,
                program.support_cycle,
                program.provision_type,
                program.contact_info,
                program.program_name
              ]
            );
            updatedCount++;
            console.log(`🔄 업데이트: ${program.program_name}`);
          } else {
            skippedCount++;
          }
        } else {
          // 새 데이터 삽입
          await db.run(
            `INSERT INTO welfare_programs 
             (program_name, program_content, responsible_dept, support_cycle, provision_type, contact_info) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              program.program_name,
              program.program_content,
              program.responsible_dept,
              program.support_cycle,
              program.provision_type,
              program.contact_info
            ]
          );
          newCount++;
          console.log(`➕ 신규 추가: ${program.program_name}`);
        }
      }

      console.log(`✅ 데이터베이스 업데이트 완료`);
      console.log(`📊 신규: ${newCount}개, 업데이트: ${updatedCount}개, 스킵: ${skippedCount}개`);
      
    } catch (error) {
      console.error('❌ 데이터베이스 저장 오류:', error);
      throw error;
    }
  }

  // 기존 DB의 복지명 목록 가져오기 (전체)
  private async getExistingProgramNames(): Promise<Set<string>> {
    try {
      const db = await DatabaseService.getDatabase();
      const existing = await db.all('SELECT program_name FROM welfare_programs');
      return new Set(existing.map(row => row.program_name));
    } catch (error) {
      console.log('⚠️ 기존 데이터 조회 실패, 빈 Set 반환:', error);
      return new Set();
    }
  }

  // 최근 저장된 복지명들 가져오기 (기준점용)
  private async getRecentProgramNames(limit: number = 20): Promise<Set<string>> {
    try {
      const db = await DatabaseService.getDatabase();
      const recent = await db.all(
        'SELECT program_name FROM welfare_programs ORDER BY id DESC LIMIT ?',
        [limit]
      );
      const recentSet = new Set(recent.map(row => row.program_name));
      console.log(`📍 기준점 설정: 최근 ${recentSet.size}개 복지명`);
      return recentSet;
    } catch (error) {
      console.log('⚠️ 최근 데이터 조회 실패, 빈 Set 반환:', error);
      return new Set();
    }
  }

  // 겹침 감지 기반 크롤링 (겹치는 거 하나라도 있으면 중단)
  private async crawlUntilOverlap(existingPrograms: Set<string>): Promise<WelfareProgram[]> {
    const allNewPrograms: WelfareProgram[] = [];
    let currentPage = 1;
    const maxPages = 10; // 최대 페이지 제한 (안전장치)

    while (currentPage <= maxPages) {
      console.log(`📄 페이지 ${currentPage} 크롤링 중...`);

      // 현재 페이지에서 데이터 추출
      const programs = await this.extractWelfarePrograms();
      
      // 새로운 프로그램만 필터링
      const newPrograms = programs.filter(program => 
        !existingPrograms.has(program.program_name)
      );

      // 기존 데이터와 겹치는지 확인 (하나라도 겹치면 중단)
      const hasOverlap = programs.some(program => 
        existingPrograms.has(program.program_name)
      );

      console.log(`📊 페이지 ${currentPage}: 전체 ${programs.length}개, 신규 ${newPrograms.length}개, 겹침 ${hasOverlap ? '있음' : '없음'}`);
      
      // 새 데이터를 결과에 추가
      allNewPrograms.push(...newPrograms);

      // 겹치는 데이터가 하나라도 있으면 중단
      if (hasOverlap) {
        console.log(`🎯 기존 데이터와 겹침 감지 - 크롤링 중단`);
        console.log('✅ 최신 데이터 수집 완료!');
        break;
      }

      console.log('🚀 겹침 없음, 다음 페이지 계속 탐색...');

      // 다음 페이지로 이동
      const hasNextPage = await this.goToNextPage();
      if (!hasNextPage) {
        console.log('📄 마지막 페이지 도달');
        break;
      }

      currentPage++;
      await this.page!.waitForTimeout(2000); // 페이지 로딩 대기
    }

    return allNewPrograms;
  }

  // 다음 페이지로 이동
  private async goToNextPage(): Promise<boolean> {
    try {
      console.log('🔍 페이지네이션 구조 분석 중...');
      
      // 페이지네이션 관련 요소들 분석
      const paginationElements = [
        '.pagination', '.paging', '.page', '.page-wrap', 
        '.page-nav', '.page-list', '.board-paging'
      ];
      
      for (const element of paginationElements) {
        const count = await this.page!.locator(element).count();
        if (count > 0) {
          const text = await this.page!.locator(element).first().textContent();
          console.log(`📄 페이지네이션 요소 발견: ${element} - ${text?.substring(0, 100)}`);
        }
      }

      // 모든 링크 확인 (페이지 관련)
      const allLinks = await this.page!.locator('a').count();
      console.log(`🔗 전체 링크 개수: ${allLinks}`);
      
      for (let i = 0; i < Math.min(allLinks, 20); i++) {
        const link = this.page!.locator('a').nth(i);
        const href = await link.getAttribute('href');
        const text = await link.textContent();
        
        if (href && (href.includes('page') || text?.includes('다음') || text?.includes('>'))) {
          console.log(`🎯 페이지 관련 링크: "${text}" -> ${href}`);
        }
      }

      // 다음 페이지 버튼 찾기 (개선된 선택자)
      const nextSelectors = [
        'a[title*="다음"]',
        'a[alt*="다음"]', 
        'a:has-text("다음")',
        'a:has-text(">")',
        'a:has-text("▶")',
        '.next',
        '.page-next',
        '[class*="next"]',
        '[id*="next"]'
      ];

      for (const selector of nextSelectors) {
        try {
          const nextButton = await this.page!.locator(selector).first();
          const count = await nextButton.count();
          
          if (count > 0) {
            const text = await nextButton.textContent();
            const href = await nextButton.getAttribute('href');
            console.log(`🔍 다음 버튼 후보: ${selector} - "${text}" -> ${href}`);
            
            const isDisabled = await nextButton.getAttribute('disabled');
            const className = await nextButton.getAttribute('class');
            
            // 비활성화되지 않은 다음 버튼이면 클릭
            if (!isDisabled && !className?.includes('disabled')) {
              await nextButton.click();
              console.log(`➡️ 다음 페이지로 이동 성공 (${selector})`);
              return true;
            }
          }
        } catch (selectorError) {
          // 특정 선택자 오류는 무시하고 계속
          continue;
        }
      }

      console.log('❌ 다음 페이지 버튼을 찾을 수 없습니다');
      return false;
      
    } catch (error) {
      console.log('⚠️ 다음 페이지 이동 실패:', error);
      return false;
    }
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
