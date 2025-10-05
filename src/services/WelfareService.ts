import OpenAI from 'openai';

export class WelfareService {
  private client: OpenAI;

  // 대폭 확장된 다국어 키워드 그룹
  private keywordGroups = {
    '임신출산': [
      // 한국어 - 임신/출산 관련
      '임신', '출산', '임신부', '산모', '분만', '신생아', '탄생', '출생', '임산부',
      '태교', '산전', '산후', '조리원', '육아휴직', '출산휴가', '모유수유', '신생아돌봄',
      '임신검진', '출산비용', '분만비', '산후조리', '임신축하금', '출산장려금',

      // 영어
      'pregnant', 'pregnancy', 'birth', 'delivery', 'maternity', 'newborn', 'prenatal', 'postnatal',
      'expectant', 'mother', 'childbirth', 'labor', 'infant', 'baby', 'maternal', 'obstetric',
      'breastfeeding', 'childcare', 'parental leave', 'maternity leave', 'birth allowance',

      // 중국어
      '怀孕', '分娩', '孕妇', '产妇', '新生儿', '产前', '产后', '生育', '婴儿', '母亲',
      '分娩费', '产假', '育儿假', '母乳喂养', '新生儿护理', '生育津贴',

      // 일본어
      '妊娠', '出産', '妊婦', '産婦', '新生児', '分娩', '産前', '産後', '赤ちゃん',
      '母親', '育児休暇', '産休', '母乳育児', '出産費用', '出産手当',

      // 러시아어
      'беременность', 'роды', 'беременная', 'роженица', 'новорожденный', 'дородовой', 'послеродовой',
      'младенец', 'мать', 'декретный отпуск', 'грудное вскармливание', 'родовые деньги',

      // 베트남어
      'mang thai', 'sinh con', 'bà bầu', 'sản phụ', 'trẻ sơ sinh', 'sinh đẻ', 'em bé',
      'mẹ', 'nghỉ thai sản', 'cho con bú', 'trợ cấp sinh con'
    ],

    '아동청소년': [
      // 한국어 - 아동/청소년 관련
      '아동', '어린이', '유아', '소아', '청소년', '자녀', '미성년자', '학생', '초등학생',
      '중학생', '고등학생', '보육', '어린이집', '유치원', '학교', '방과후', '돌봄',
      '아동수당', '양육비', '보육료', '급식비', '교육비', '학용품비', '체험활동비',
      '아동학대', '아동보호', '위기아동', '취약아동', '한부모아동', '조손아동',

      // 영어
      'child', 'children', 'kid', 'infant', 'toddler', 'youth', 'minor', 'juvenile', 'student',
      'elementary', 'middle school', 'high school', 'childcare', 'daycare', 'kindergarten',
      'after school', 'child allowance', 'child support', 'school meal', 'education fee',
      'child abuse', 'child protection', 'vulnerable children',

      // 중국어
      '儿童', '小孩', '幼儿', '青少年', '未成年', '孩子', '学生', '小学生', '中学生',
      '托儿所', '幼儿园', '课后', '儿童津贴', '抚养费', '学费', '儿童保护',

      // 일본어
      '児童', '子供', '幼児', '青少年', '未成年', '子ども', '学生', '小学生', '中学生',
      '保育園', '幼稚園', '学童', '児童手当', '養育費', '学費', '児童保護',

      // 러시아어
      'ребенок', 'дети', 'младенец', 'подросток', 'несовершеннолетний', 'ученик',
      'детский сад', 'школа', 'детское пособие', 'алименты', 'защита детей',

      // 베트남어
      'trẻ em', 'trẻ con', 'trẻ nhỏ', 'thanh thiếu niên', 'vị thành niên', 'học sinh',
      'nhà trẻ', 'mẫu giáo', 'trường học', 'trợ cấp trẻ em', 'học phí', 'bảo vệ trẻ em'
    ],

    '노인고령자': [
      // 한국어
      '노인', '고령자', '어르신', '노령', '실버', '경로', '노년', '치매', '요양',
      '노인장기요양', '요양원', '요양병원', '데이케어', '노인돌봄', '독거노인',
      '기초연금', '노령연금', '경로우대', '노인일자리', '실버일자리', '노인복지관',

      // 영어
      'elderly', 'senior', 'aged', 'old', 'geriatric', 'pensioner', 'retirement',
      'nursing home', 'care facility', 'day care', 'elder care', 'dementia',
      'pension', 'senior job', 'elderly welfare', 'elderly health',

      // 중국어
      '老人', '老年人', '高龄', '长者', '老龄', '养老', '养老院', '老年痴呆',
      '养老金', '老年工作', '老年福利',

      // 일본어
      '高齢者', '老人', '年配', 'シニア', '老年', '介護', '老人ホーム', '認知症',
      '年金', 'シルバー人材', '高齢者福祉',

      // 러시아어
      'пожилой', 'старший', 'престарелый', 'пенсионер', 'дом престарелых',
      'деменция', 'пенсия', 'забота о пожилых',

      // 베트남어
      'người già', 'người cao tuổi', 'người lớn tuổi', 'hưu trí',
      'viện dưỡng lão', 'sa sút trí tuệ', 'lương hưu'
    ],

    '장애인': [
      // 한국어
      '장애인', '장애', '장애자', '시각장애', '청각장애', '지체장애', '뇌병변장애',
      '발달장애', '정신장애', '신장장애', '심장장애', '호흡기장애', '간장애',
      '장애인활동지원', '장애인연금', '장애수당', '재활', '보조기구', '휠체어',

      // 영어
      'disability', 'disabled', 'handicapped', 'visual impairment', 'hearing impairment',
      'physical disability', 'intellectual disability', 'mental disability',
      'disability pension', 'rehabilitation', 'assistive device', 'wheelchair',

      // 중국어
      '残疾人', '残疾', '视力障碍', '听力障碍', '肢体残疾', '智力残疾', '精神残疾',
      '残疾人津贴', '康复', '辅助器具', '轮椅',

      // 일본어
      '障害者', '障害', '視覚障害', '身体障害', '知的障害', '精神障害',
      '障害年金', 'リハビリ', '補助具', '車椅子',

      // 러시아어
      'инвалид', 'инвалидность', 'слепой', 'глухой', 'физическая инвалидность',
      'пенсия по инвалидности', 'реабилитация', 'инвалидная коляска',

      // 베트남어
      'người khuyết tật', 'khuyết tật', 'mù', 'điếc', 'tàn tật',
      'trợ cấp khuyết tật', 'phục hồi chức năng', 'xe lăn'
    ],

    '주거주택': [
      // 한국어
      '주거', '주택', '임대', '거주', '매입', '집', '아파트', '빌라', '원룸', '오피스텔',
      '전세', '월세', '보증금', '임대료', '주거급여', '전월세대출', '주택구입자금',
      '공공임대', '영구임대', '국민임대', '행복주택', '신혼희망타운',

      // 영어
      'housing', 'home', 'house', 'apartment', 'rental', 'rent', 'residence', 'accommodation',
      'lease', 'deposit', 'public housing', 'social housing', 'housing allowance',

      // 중국어
      '住房', '房屋', '公寓', '租赁', '居住', '住宅', '租金', '押金',
      '公共住房', '住房补贴',

      // 일본어
      '住居', '住宅', 'アパート', '賃貸', '居住', '家', '家賃', '敷金',
      '公営住宅', '住宅手当',

      // 러시아어
      'жилье', 'дом', 'квартира', 'аренда', 'жилище', 'арендная плата',
      'социальное жилье', 'жилищное пособие',

      // 베트남어
      'nhà ở', 'chỗ ở', 'căn hộ', 'thuê nhà', 'cư trú', 'nhà cửa', 'tiền thuê',
      'nhà ở xã hội', 'trợ cấp nhà ở'
    ],

    '일자리고용': [
      // 한국어
      '일자리', '취업', '고용', '직업', '직장', '경제활동', '구직', '채용', '면접',
      '실업', '실업급여', '구직급여', '취업성공패키지', '직업훈련', '기술교육',
      '창업', '자영업', '프리랜서', '아르바이트', '파트타임', '정규직', '비정규직',

      // 영어
      'job', 'employment', 'work', 'career', 'occupation', 'workplace', 'hiring',
      'unemployment', 'unemployment benefit', 'job training', 'vocational training',
      'startup', 'self-employed', 'freelancer', 'part-time', 'full-time',

      // 중국어
      '工作', '就业', '职业', '职场', '雇佣', '招聘', '失业', '失业保险',
      '职业培训', '创业', '自雇', '兼职', '全职',

      // 일본어
      '仕事', '就職', '雇用', '職業', '職場', '採用', '失業', '失業保険',
      '職業訓練', '起業', '自営業', 'アルバイト', '正社員',

      // 러시아어
      'работа', 'трудоустройство', 'занятость', 'профессия', 'найм', 'безработица',
      'пособие по безработице', 'профессиональное обучение', 'предпринимательство',

      // 베트남어
      'việc làm', 'công việc', 'nghề nghiệp', 'tuyển dụng', 'thất nghiệp',
      'bảo hiểm thất nghiệp', 'đào tạo nghề', 'khởi nghiệp'
    ],

    '건강의료': [
      // 한국어
      '의료', '건강', '치료', '병원', '보건', '질병', '진료', '검진', '예방접종',
      '건강보험', '의료급여', '본인부담금', '의료비', '약값', '처방전',
      '정신건강', '우울증', '스트레스', '상담', '심리치료', '정신과',

      // 영어
      'medical', 'health', 'treatment', 'hospital', 'healthcare', 'disease', 'clinic',
      'health insurance', 'medical aid', 'medical expenses', 'prescription',
      'mental health', 'depression', 'stress', 'counseling', 'psychotherapy',

      // 중국어
      '医疗', '健康', '治疗', '医院', '保健', '疾病', '诊所', '医疗保险',
      '医疗费', '处方', '心理健康', '抑郁症',

      // 일본어
      '医療', '健康', '治療', '病院', '保健', '疾病', '診療', '健康保険',
      '医療費', '処方箋', 'メンタルヘルス', 'うつ病',

      // 러시아어
      'медицина', 'здоровье', 'лечение', 'больница', 'болезнь', 'клиника',
      'медицинская страховка', 'медицинские расходы', 'рецепт', 'психическое здоровье',

      // 베트남어
      'y tế', 'sức khỏe', 'điều trị', 'bệnh viện', 'bệnh tật', 'phòng khám',
      'bảo hiểm y tế', 'chi phí y tế', 'đơn thuốc', 'sức khỏe tâm thần'
    ],

    '교육학습': [
      // 한국어
      '교육', '학습', '학업', '교육비', '학비', '등록금', '장학금', '학자금대출',
      '방과후학교', '사교육', '학원', '과외', '온라인교육', '원격교육',
      '평생교육', '직업교육', '성인교육', '문해교육', '다문화교육',

      // 영어
      'education', 'learning', 'study', 'school', 'tuition', 'scholarship',
      'student loan', 'after school', 'private education', 'online education',
      'lifelong learning', 'vocational education', 'adult education',

      // 중국어
      '教育', '学习', '学业', '学费', '奖学金', '学生贷款', '课外教育',
      '在线教育', '终身教育', '职业教育',

      // 일본어
      '教育', '学習', '学業', '学費', '奨学金', '学生ローン', '課外教育',
      'オンライン教育', '生涯教育', '職業教育',

      // 러시아어
      'образование', 'обучение', 'учеба', 'школа', 'стипендия', 'студенческий кредит',
      'онлайн образование', 'непрерывное образование', 'профессиональное образование',

      // 베트남어
      'giáo dục', 'học tập', 'học phí', 'học bổng', 'vay học sinh',
      'giáo dục trực tuyến', 'giáo dục suốt đời', 'giáo dục nghề nghiệp'
    ]
  };

  constructor() {
    this.client = new OpenAI({
      apiKey: 'ollama',
      baseURL: 'http://localhost:11434/v1'
    });
  }

  async processQuestion(question: string) {
    try {
      // 1단계: 간단한 문자열 매칭으로 키워드 그룹 선택 (LLM 호출 제거!)
      const selectedGroups = this.selectKeywordGroupsByMatching(question);
      console.log('🎯 매칭된 키워드 그룹:', selectedGroups);

      // 2단계: 선택된 그룹의 키워드 확장
      const expandedKeywords = this.expandKeywordGroups(selectedGroups);
      console.log('🔍 확장된 키워드:', expandedKeywords.slice(0, 20).join(', '), '...');
      
      // 3단계: 서버에서 직접 SQL 생성 (LLM 호출 제거!)
      const { sql, params } = this.generateSQLDirectly(expandedKeywords);
      console.log('✅ 생성된 SQL (Prepared Statement)');

      // 4단계: SQLite에서 SQL 실행 (Prepared Statement 사용)
      const queryResult = await this.executeSQLWithParams(sql, params);
      console.log('📊 검색 결과:', queryResult.rowCount, '개');
      
      // 5단계: LLM으로 자연어 응답 생성 (유일한 LLM 호출!)
      const naturalResponse = await this.generateNaturalResponse(question, queryResult);

      return {
        response: naturalResponse,
        rowCount: queryResult.rowCount
      };

    } catch (error) {
      throw new Error(`복지 정보 처리 중 오류: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  // 간단한 문자열 매칭으로 키워드 그룹 선택 (LLM 대체)
  private selectKeywordGroupsByMatching(question: string): string[] {
    const lowerQuestion = question.toLowerCase();
    const selectedGroups: string[] = [];
    
    // 각 키워드 그룹의 대표 키워드 (빠른 매칭용)
    const groupKeywords: Record<string, string[]> = {
      '임신출산': ['임신', '출산', '산모', '신생아', 'pregnant', 'birth', 'maternity', 'newborn', '怀孕', '分娩', '妊娠', '出産'],
      '아동청소년': ['아동', '어린이', '청소년', '자녀', '보육', 'child', 'kid', 'youth', 'student', '儿童', '青少年', '児童', '子供'],
      '노인고령자': ['노인', '고령', '어르신', '노년', '치매', 'elderly', 'senior', 'aged', '老人', '高龄', '高齢者', '介護'],
      '장애인': ['장애', 'disability', 'disabled', 'handicapped', '残疾', '障害'],
      '주거주택': ['주거', '주택', '임대', '집', 'housing', 'home', 'rent', '住房', '住宅', 'アパート'],
      '일자리고용': ['일자리', '취업', '고용', '직업', 'job', 'employment', 'work', '工作', '就业', '仕事'],
      '건강의료': ['건강', '의료', '병원', '치료', 'health', 'medical', 'hospital', '医疗', '健康', '医療'],
      '교육학습': ['교육', '학습', '학교', '학비', 'education', 'school', 'study', '教育', '学习', '教育']
    };
    
    for (const [group, keywords] of Object.entries(groupKeywords)) {
      if (keywords.some(keyword => lowerQuestion.includes(keyword))) {
        selectedGroups.push(group);
      }
    }
    
    // 기본값: 매칭 안되면 모든 그룹
    return selectedGroups.length > 0 ? selectedGroups : Object.keys(groupKeywords);
  }

  // 선택된 그룹의 모든 키워드 확장
  private expandKeywordGroups(selectedGroups: string[]): string[] {
    const expandedKeywords: string[] = [];

    selectedGroups.forEach(group => {
      if (this.keywordGroups[group]) {
        expandedKeywords.push(...this.keywordGroups[group]);
      }
    });

    return [...new Set(expandedKeywords)]; // 중복 제거
  }

  // 서버에서 직접 SQL 생성 (LLM 대체, Prepared Statement 사용)
  private generateSQLDirectly(keywords: string[]): { sql: string, params: string[] } {
    // 상위 30개 키워드만 사용 (성능 최적화)
    const topKeywords = keywords.slice(0, 30);
    
    // program_name과 program_content를 합쳐서 단일 검색 (2배 빠름!)
    const whereClause = topKeywords
      .map(() => `(program_name || ' ' || program_content) LIKE ?`)
      .join(' OR ');
    
    const sql = `
      SELECT program_name, program_content, responsible_dept, support_cycle, provision_type, contact_info
      FROM welfare_programs 
      WHERE ${whereClause}
      LIMIT 20
    `;
    
    const params = topKeywords.map(k => `%${k}%`);
    
    return { sql, params };
  }

  // Prepared Statement로 SQL 실행
  private async executeSQLWithParams(sql: string, params: string[]): Promise<{ data: any[], rowCount: number }> {
    try {
      const { DatabaseService } = await import('../database/DatabaseService');
      const result = await DatabaseService.executeQueryWithParams(sql, params);
      
      return {
        data: result,
        rowCount: result.length
      };
    } catch (error) {
      console.error('데이터베이스 오류:', error);
      return {
        data: [],
        rowCount: 0
      };
    }
  }

  private async generateNaturalResponse(question: string, queryResult: { data: any[], rowCount: number }): Promise<string> {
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
      model: 'mistral:latest',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `질문: ${question}\n\n조회 결과:\n${dataText}` }
      ],
      temperature: 0.7,
      max_tokens: 500  // 1000 → 500으로 줄임
    });

    return response.choices[0]?.message?.content?.trim() || '답변 생성에 실패했습니다.';
  }
}
