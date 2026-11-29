# 시스템 구조 · User Flow

## System Architecture

```mermaid
flowchart LR
    U[사용자] --> F["React + Vite<br/>(Vercel)"]
    F -. "REST / JSON (14주차 연동)" .-> C
    subgraph B["Spring Boot (Render)"]
        C[Controller] --> S[Service] --> R[Repository]
        S --> FS[FileStorageService]
    end
    R --> DB[(MariaDB)]
    FS --> D[("uploads/")]
```

- 현재 Frontend는 `src/api.js`의 localStorage mock을 사용하며 Backend와 연동 전
- 계층 분리: Controller(요청·응답), Service(트랜잭션·업무 규칙), Repository(DB 접근)
- 파일 본문은 디스크, 메타데이터는 DB에 저장

## 화면 – API 연결 (연동 계획)

| 화면 | 경로 | API |
|---|---|---|
| 목록 | `/` | `GET /api/items` |
| 상세 | `/items/:id` | `GET /api/items/{id}`, `DELETE /api/items/{id}` |
| 등록 | `/items/new` | `POST /api/items`, `POST /api/items/{itemId}/attachments` |
| 수정 | `/items/:id/edit` | `GET /api/items/{id}`, `PUT /api/items/{id}` |

반환 처리(`PATCH /api/items/{id}/return`)는 Backend만 구현, 화면 없음.

## User Flow: 신고 등록

```mermaid
sequenceDiagram
    actor U as 사용자
    participant F as React
    participant C as LostItemController
    participant S as LostItemService
    participant R as LostItemRepository
    participant DB as MariaDB
    U->>F: 신고 정보 입력 후 등록
    F->>C: POST /api/items
    C->>C: @Valid 검증
    alt 검증 실패
        C-->>F: 400 Bad Request
    else 검증 성공
        C->>S: create(request)
        S->>S: 문자열 앞뒤 공백 제거
        S->>R: save(LostItem)
        R->>DB: INSERT lost_item
        DB-->>R: id
        R-->>S: LostItem
        S-->>C: LostItemResponse
        C-->>F: 201 Created
        F-->>U: 상세 화면 이동
    end
```

## Frontend – Backend 계약 차이 (연동 전 해결 필요)

| 항목 | Frontend (mock) | Backend |
|---|---|---|
| `category` | 한글 문자열 | enum |
| `date`, 기간 검색 | 있음 | 없음 |
| `contact` | 없음 | 필수 |
| `description` | 선택 | 필수 |
| 사진 | `image` 1개 (data URL) | `attachments` 배열 (multipart) |
| 파일 제한 | `image/*`, 1MB | jpg·jpeg·png·gif, 10MB |
| 페이지네이션·정렬 | 있음 | 없음 |
| CORS | - | 미설정 |
