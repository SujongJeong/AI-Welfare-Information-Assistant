# 복지 데이터베이스 스키마

이 디렉토리는 복지 데이터 기반 LLM 에이전트 시스템의 Oracle 데이터베이스 스키마와 관련 파일들을 포함합니다.

## 파일 구조

```
database/
├── README.md                 # 이 파일
├── schema/
│   ├── welfare_schema.sql   # 데이터베이스 스키마 정의
│   └── sample_data.sql      # 샘플 데이터 삽입
└── scripts/                 # 유틸리티 스크립트 (추후 추가)
```

## 데이터베이스 스키마 개요

### 주요 테이블

#### 1. welfare_programs (복지_제도)
복지 제도 정보를 저장하는 메인 테이블

| 컬럼명 | 데이터 타입 | 설명 |
|--------|-------------|------|
| id | NUMBER (PK) | 고유 식별자 |
| program_name | VARCHAR2(200) | 복지명 |
| program_content | CLOB | 복지내용 |
| responsible_dept | VARCHAR2(100) | 담당부처 |
| support_cycle | VARCHAR2(50) | 지원주기 |
| provision_type | VARCHAR2(50) | 제공유형 |
| contact_info | VARCHAR2(500) | 문의처 |
| created_date | DATE | 등록일 |
| updated_date | DATE | 수정일 |
| status | VARCHAR2(20) | 상태 |

#### 2. user_queries (사용자_질의)
사용자 질의 로그 및 분석을 위한 테이블

| 컬럼명 | 데이터 타입 | 설명 |
|--------|-------------|------|
| id | NUMBER (PK) | 고유 식별자 |
| user_question | CLOB | 사용자 질문 |
| generated_sql | CLOB | 생성된 SQL |
| query_result | CLOB | 쿼리 결과 |
| response_text | CLOB | 응답 텍스트 |
| execution_time | NUMBER | 실행 시간 |
| created_date | DATE | 생성일 |
| user_session | VARCHAR2(100) | 사용자 세션 |
| status | VARCHAR2(20) | 상태 |

## 설치 및 설정

### 1. 데이터베이스 연결
Oracle Database 19c 이상이 필요합니다.

```sql
-- 데이터베이스 연결 (SQL*Plus 또는 SQL Developer 사용)
sqlplus username/password@hostname:port/service_name
```

### 2. 스키마 생성
```sql
-- 스키마 생성
@welfare_schema.sql
```

### 3. 샘플 데이터 삽입
```sql
-- 샘플 데이터 삽입
@sample_data.sql
```

### 4. 데이터 확인
```sql
-- 테이블 생성 확인
SELECT table_name FROM user_tables WHERE table_name IN ('WELFARE_PROGRAMS', 'USER_QUERIES');

-- 샘플 데이터 확인
SELECT COUNT(*) FROM welfare_programs;
SELECT program_name, responsible_dept FROM welfare_programs ORDER BY id;
```

## 인덱스 정보

성능 최적화를 위해 다음 인덱스들이 생성됩니다:

- `idx_program_name`: 복지명 검색
- `idx_responsible_dept`: 담당부처별 검색
- `idx_provision_type`: 제공유형별 검색
- `idx_dept_provision`: 복합 인덱스 (담당부처 + 제공유형)
- `idx_status`: 상태별 검색
- `idx_created_date`: 생성일 기준 검색

## 제약 조건

- `status`: 'ACTIVE' 또는 'INACTIVE'만 허용
- `provision_type`: '현금', '현물', '서비스', '혼합'만 허용
- `query_status`: 'SUCCESS', 'ERROR', 'TIMEOUT'만 허용

## 샘플 쿼리

### 기본 검색 쿼리
```sql
-- 모든 복지 제도 조회
SELECT program_name, responsible_dept, provision_type 
FROM welfare_programs 
WHERE status = 'ACTIVE'
ORDER BY program_name;

-- 특정 부처의 복지 제도 조회
SELECT program_name, program_content, contact_info
FROM welfare_programs 
WHERE responsible_dept = '보건복지부' 
AND status = 'ACTIVE';

-- 현금 지원 복지 제도 조회
SELECT program_name, support_cycle, contact_info
FROM welfare_programs 
WHERE provision_type = '현금' 
AND status = 'ACTIVE';
```

### LLM이 생성할 수 있는 쿼리 예시
```sql
-- "아동 관련 복지 제도가 뭐가 있나요?"
SELECT program_name, program_content, responsible_dept, contact_info
FROM welfare_programs 
WHERE UPPER(program_name) LIKE '%아동%' 
OR UPPER(program_content) LIKE '%아동%'
AND status = 'ACTIVE';

-- "월 지원 복지 제도 알려주세요"
SELECT program_name, program_content, responsible_dept, contact_info
FROM welfare_programs 
WHERE support_cycle LIKE '%월%' 
AND status = 'ACTIVE';

-- "보건복지부에서 하는 현금 지원 제도는?"
SELECT program_name, program_content, support_cycle, contact_info
FROM welfare_programs 
WHERE responsible_dept = '보건복지부' 
AND provision_type = '현금'
AND status = 'ACTIVE';
```

## 유지보수

### 데이터 업데이트
```sql
-- 복지 제도 정보 수정
UPDATE welfare_programs 
SET program_content = '새로운 내용', 
    updated_date = SYSDATE 
WHERE id = 1;

-- 복지 제도 비활성화
UPDATE welfare_programs 
SET status = 'INACTIVE', 
    updated_date = SYSDATE 
WHERE id = 1;
```

### 성능 모니터링
```sql
-- 인덱스 사용률 확인
SELECT index_name, num_rows, last_analyzed 
FROM user_indexes 
WHERE table_name = 'WELFARE_PROGRAMS';

-- 쿼리 실행 통계 확인
SELECT AVG(execution_time) as avg_time, 
       COUNT(*) as total_queries,
       status
FROM user_queries 
WHERE created_date >= SYSDATE - 7
GROUP BY status;
```

## 보안 고려사항

1. **접근 제어**: 적절한 사용자 권한 설정
2. **데이터 마스킹**: 민감한 정보 보호
3. **감사 로그**: 데이터 접근 및 수정 로그 관리
4. **백업**: 정기적인 데이터 백업 수행

## 확장 계획

향후 다음과 같은 확장을 고려할 수 있습니다:

1. **지역별 복지 정보**: 지역 테이블 추가
2. **사용자 관리**: 사용자 테이블 및 개인화 기능
3. **복지 카테고리**: 복지 분류 체계 추가
4. **신청 현황**: 신청 및 승인 현황 관리
5. **통계 분석**: 복지 이용 통계 테이블 추가







