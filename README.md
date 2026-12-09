# Campus Lost

한동대학교 캠퍼스 분실물·습득물 신고 게시판 (웹서비스개발 3팀)

- 분실·습득 신고 등록, 조회, 수정, 삭제 (CRUD)
- 키워드, 카테고리, 장소, 날짜 및 반환 상태 기반 복합검색
- 페이지네이션 및 최신순·오래된순 정렬
- 분실물 반환 처리
- 사진 업로드·조회·다운로드
- 회원가입 및 로그인 (Spring Security, Google OAuth2)
- 캠퍼스 지도 기반 건물별 분실물·습득물 조회
- Backend: Java 23, Spring Boot 3.5, Spring Data JPA, MariaDB, Swagger
- Frontend: React, Vite, Leaflet, React-Leaflet

> Frontend와 Backend는 REST API를 기반으로 연동되며, Vercel과 Render를 통해 배포됩니다.

## 캠퍼스 지도

- OpenStreetMap 기반 한동대학교 캠퍼스 지도
- 교내 주요 건물 및 시설 25개 표시
- 건물별 분실·습득 신고 개수 및 유형 표시
- 건물 이름과 별칭을 활용한 자동 위치 매칭
    - 예: 오석, 오석관 3층, 도서관 → 오석관
    - 예: 뉴턴, 뉴턴홀 201호 → 뉴턴홀
- 마커 클릭을 통한 신고 목록 및 상세 정보 조회
- 기존 복합검색과 지도 기능 연동
- 목록 보기 / 지도 보기 전환


기존 Backend API와 데이터베이스 구조를 유지하면서
Frontend에 지도 기능을 구현하였습니다.

지도 데이터: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

## URL

| 구분 | URL |
|---|---|
| GitHub | https://github.com/2026-2-WebService-Team3/Campus-Lost |
| Frontend | https://campus-lost-tan.vercel.app/ |
| Backend | https://campus-lost-lznv.onrender.com/api/items |
| Swagger (로컬) | http://localhost:8080/swagger-ui/index.html |

## 실행 방법

### Backend

요구 사항: JDK 23, MariaDB

1. DB 생성

```sql
CREATE DATABASE campus_lost;
```

2. 접속 정보에 맞게 환경 변수 설정 후 실행 (해당 계정에 `campus_lost` 권한 필요)

```bash
cd backend
export DB_URL=jdbc:mariadb://localhost:3306/campus_lost
export DB_USERNAME=<username>
export DB_PASSWORD=<password>
./gradlew bootRun
```

Google 로그인 사용 시 Google OAuth2 관련 환경 변수 설정이 요구됩니다.
### Frontend

요구 사항: Node.js 22.13 이상 (LTS)

```bash
cd frontend
npm install
npm run dev
```

접속: http://localhost:5173 

## 설계 문서

- [시스템 구조 및 User Flow](docs/architecture.md)
- [ERD 및 데이터베이스 설계](docs/erd.md)
- [REST API 명세](docs/api.md)

## 담당 기능

| 팀원 | 담당                                                                                                                   |
|---|----------------------------------------------------------------------------------------------------------------------|
|이어진| 분실,습득 신고 CRUD, 기본 및 복합검색, JPA Specification, 페이지네이션 및 정렬, Frontend REST API 연동, 캠퍼스 지도 기능 ,Swagger Test              |
|윤성현| 분실물 반환 처리, 사진 업로드·조회·다운로드, 공통 예외 처리, Spring Security 기반 인증 및 인가, Google OAuth2 로그인, User 글 관리, Frontend UI 및 반응형 디자인 |
