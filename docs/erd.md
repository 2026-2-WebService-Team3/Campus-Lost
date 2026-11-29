# ERD · DB 설계

```mermaid
erDiagram
    lost_item ||--o{ attachments : has
    lost_item {
        bigint id PK
        varchar title "100, NOT NULL"
        varchar description "2000, NOT NULL"
        enum type "LOST, FOUND"
        enum status "UNRETURNED, RETURNED"
        enum category "NOT NULL"
        varchar location "100, NOT NULL"
        varchar contact "100, NOT NULL"
        datetime created_at "NOT NULL"
        datetime updated_at "NOT NULL"
    }
    attachments {
        bigint id PK
        bigint lost_item_id FK "NOT NULL"
        varchar original_filename "255, NOT NULL"
        varchar stored_filename UK "255, NOT NULL"
        varchar content_type "255, NOT NULL"
        bigint file_size "NOT NULL"
    }
```

`category`: `ELECTRONICS`, `WALLET_CARD`, `BAG`, `CLOTHING`, `BOOK_STATIONERY`, `ETC`

## 설계 이유

- `lost_item`: 분실·습득 신고는 속성이 같으므로 한 테이블로 두고 `type`으로 구분
- `attachments`: 신고 1건에 사진 여러 장 → 별도 테이블 (1:N)
- `status`: 반환 여부. 일반 수정(PUT)과 분리해 전용 API로만 변경
- `stored_filename`: UUID 저장명으로 동일 파일명 덮어쓰기 방지, 원본명은 다운로드에 사용
- enum은 `EnumType.STRING`: 상수 순서가 바뀌어도 저장값 의미 유지

## JPA 대응

| 테이블 | Entity | 매핑 |
|---|---|---|
| `lost_item` | `LostItem` | `@OneToMany(mappedBy = "lostItem", cascade = ALL, orphanRemoval = true)` |
| `attachments` | `Attachment` | `@ManyToOne(fetch = LAZY, optional = false)`, `@JoinColumn(name = "lost_item_id")` |

- 연관관계 주인: `Attachment.lostItem`
- 신고 삭제 시 첨부 행은 cascade로 삭제, 실제 파일은 Service에서 삭제
- `created_at`, `updated_at`: JPA Auditing
