# Campus Lost

캠퍼스 분실물·습득물 신고 게시판 (웹서비스개발 3팀)

- 분실·습득 신고 등록, 조회, 수정, 삭제
- 카테고리 검색, 반환 처리(API)
- 사진 업로드·조회·다운로드
- Backend: Java 23, Spring Boot 3.5, Spring Data JPA, MariaDB, Swagger
- Frontend: React, Vite

> 현재 Frontend는 localStorage mock으로 동작하며 Backend와 연동 전입니다.

## URL

| 구분 | URL                                 |
|---|-------------------------------------|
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

### Frontend

요구 사항: Node.js 22.13 이상 (LTS)

```bash
cd frontend
npm install
npm run dev
```

접속: http://localhost:5173

## 담당 기능

| 팀원                                     | 담당 |
|----------------------------------------|---|
| [이어진](https://github.com/eojinleecode) | 신고 CRUD, 카테고리 기본 검색 |
| [윤성현](https://github.com/dbseend)      | 반환 처리, 사진 업로드·다운로드 |
