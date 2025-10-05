"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bokjiro_crawler_1 = require("./bokjiro-crawler");
async function saveWelfareDataToDB() {
    console.log('🚀 복지로 데이터 크롤링 및 DB 저장 시작');
    try {
        const crawler = new bokjiro_crawler_1.BokjiroCrawler();
        // 1단계: 크롤링 실행
        console.log('📡 복지로 사이트 크롤링 중...');
        const programs = await crawler.crawlWelfarePrograms();
        if (programs.length === 0) {
            console.log('❌ 크롤링된 데이터가 없습니다.');
            return;
        }
        // 2단계: 데이터베이스 저장
        console.log(`💾 ${programs.length}개 프로그램을 데이터베이스에 저장 중...`);
        await crawler.saveToDatabase(programs);
        // 3단계: 저장된 데이터 확인
        console.log('\n=== 저장된 데이터 샘플 ===');
        programs.slice(0, 3).forEach((program, index) => {
            console.log(`\n${index + 1}. ${program.program_name}`);
            console.log(`   담당부처: ${program.responsible_dept}`);
            console.log(`   지원주기: ${program.support_cycle}`);
            console.log(`   제공유형: ${program.provision_type}`);
            console.log(`   문의처: ${program.contact_info}`);
        });
        console.log(`\n✅ 성공! ${programs.length}개 복지 프로그램이 데이터베이스에 저장되었습니다.`);
        console.log('🎯 이제 LLM 에이전트가 실제 복지 데이터를 사용할 수 있습니다!');
    }
    catch (error) {
        console.error('❌ 오류 발생:', error);
    }
}
// 스크립트 실행
if (require.main === module) {
    saveWelfareDataToDB();
}
