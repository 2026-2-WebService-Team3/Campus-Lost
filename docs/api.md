# REST API 명세

Swagger UI: `/swagger-ui/index.html`

## Endpoint

| Method | Endpoint | Request | 성공 | 오류 |
|---|---|---|---|---|
| GET | `/api/items` | query `category` (선택) | 200 `LostItemResponse[]` | 400 |
| GET | `/api/items/{id}` | - | 200 `LostItemResponse` | 400, 404 |
| POST | `/api/items` | `LostItemRequest` | 201 `LostItemResponse` | 400 |
| PUT | `/api/items/{id}` | `LostItemRequest` | 200 `LostItemResponse` | 400, 404 |
| DELETE | `/api/items/{id}` | - | 204 | 400 |
| PATCH | `/api/items/{id}/return` | - | 200 `LostItemResponse` | 400, 404, 409 |
| POST | `/api/items/{itemId}/attachments` | multipart `files` | 201 `AttachmentResponse[]` | 400, 404, 413, 415, 500 |
| GET | `/api/attachments/{id}/view` | - | 200 이미지 (inline) | 400, 404, 415 |
| GET | `/api/attachments/{id}/download` | - | 200 파일 (attachment) | 400, 404 |

- DELETE는 존재하지 않는 ID에도 204
- 검색 Query Method: `findByCategory` (`GET /api/items?category=BAG`)
- Swagger 문서의 응답 코드는 현재 `200`으로만 표시되며 실제 코드는 위 표와 같음

## LostItemRequest

| 필드 | 타입 | 검증 |
|---|---|---|
| `title` | string | 필수, 100자 이하 |
| `description` | string | 필수, 2000자 이하 |
| `type` | `LOST` \| `FOUND` | 필수 |
| `category` | enum ([ERD](erd.md) 참고) | 필수 |
| `location` | string | 필수, 100자 이하 |
| `contact` | string | 필수, 100자 이하 |

```json
{
  "title": "검은 지갑",
  "description": "검정 가죽",
  "type": "LOST",
  "category": "WALLET_CARD",
  "location": "뉴턴홀",
  "contact": "010-0000-0000"
}
```

## LostItemResponse

```json
{
  "id": 1,
  "title": "검은 지갑",
  "description": "검정 가죽",
  "type": "LOST",
  "status": "UNRETURNED",
  "category": "WALLET_CARD",
  "location": "뉴턴홀",
  "contact": "010-0000-0000",
  "createdAt": "2026-11-29T01:33:48.29945",
  "updatedAt": "2026-11-29T01:33:48.29945",
  "attachments": []
}
```

## AttachmentResponse

`id`, `originalFilename`, `contentType`, `fileSize`

- 허용 확장자: jpg, jpeg, png, gif (확장자 기준 검사)
- 파일당 10MB, 요청당 30MB

## 오류 응답

```json
{
  "code": "LOST_ITEM_NOT_FOUND",
  "message": "신고를 찾을 수 없습니다. ID: 999"
}
```

| 상태 | code | 발생 상황 |
|---|---|---|
| 400 | `VALIDATION_FAILED` | `@Valid` 검증 실패 |
| 400 | `INVALID_JSON` | JSON 문법 오류, 잘못된 enum 값 (body) |
| 400 | `INVALID_PARAMETER` | 경로·쿼리 파라미터 타입 불일치 |
| 400 | `BAD_REQUEST` | 파일 이름·확장자 오류, 빈 업로드 |
| 404 | `LOST_ITEM_NOT_FOUND` | 없는 신고 |
| 404 | `ATTACHMENT_NOT_FOUND` | 없는 첨부파일, 저장된 파일 유실 |
| 409 | `ALREADY_RETURNED` | 중복 반환 처리 |
| 413 | `FILE_TOO_LARGE` | 업로드 용량 초과 (환경에 따라 연결이 먼저 끊길 수 있음) |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 이미지가 아닌 파일 미리보기 |
| 500 | `INTERNAL_SERVER_ERROR` | 파일 저장·삭제 실패 |

- 업로드 요청이 multipart가 아닌 경우(415), 지원하지 않는 Method(405), 없는 경로(404)는 Spring Boot 기본 형식

## 설계 이유

- 자원 중심 URL(`/api/items`)과 HTTP Method로 CRUD 구분
- Entity 대신 DTO를 주고받아 DB 구조와 API 계약 분리
- 반환 처리는 상태 일부만 바꾸므로 `PATCH` 전용 Endpoint, 중복 처리는 409
