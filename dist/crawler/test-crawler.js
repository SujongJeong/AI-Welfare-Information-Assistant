"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bokjiro_crawler_1 = require("./bokjiro-crawler");
async function testCrawler() {
    console.log('🚀 복지로 크롤러 테스트 시작');
    try {
        const crawler = new bokjiro_crawler_1.BokjiroCrawler();
        // 1단계: 크롤링 실행
        const programs = await crawler.crawlWelfarePrograms();
        // 2단계: 결과 출력
        console.log('\n=== 크롤링 결과 ===');
        programs.slice(0, 5).forEach((program, index) => {
            console.log(`\n${index + 1}. ${program.program_name}`);
            console.log(`   내용: ${program.program_content.substring(0, 100)}...`);
            console.log(`   담당부처: ${program.responsible_dept}`);
            console.log(`   지원주기: ${program.support_cycle}`);
            console.log(`   제공유형: ${program.provision_type}`);
            console.log(`   문의처: ${program.contact_info}`);
        });
        // 3단계: 데이터베이스 저장 (옵션)
        if (programs.length > 0) {
            console.log('\n💾 데이터베이스에 저장하시겠습니까? (y/n)');
            // 자동으로 저장하지 않고 수동 확인 후 저장
            // await crawler.saveToDatabase(programs);
        }
        console.log(`\n✅ 테스트 완료: 총 ${programs.length}개 프로그램 발견`);
    }
    catch (error) {
        console.error('❌ 테스트 실패:', error);
    }
}
// 스크립트 실행
if (require.main === module) {
    testCrawler();
}
