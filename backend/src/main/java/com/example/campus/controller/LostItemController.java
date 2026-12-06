
package com.example.campus.controller;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.dto.LostItemResponse;
import com.example.campus.dto.PageResponse;

import com.example.campus.entity.Category;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.ItemStatus;

import com.example.campus.service.LostItemService;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class LostItemController {

    private final LostItemService lostItemService;

    // 목록 조회 (페이지)
    @Operation(
            summary = "신고 목록 조회",
            description = "전체 또는 카테고리별 신고를 최신순으로 페이지 조회합니다."
    )
    @GetMapping
    public ResponseEntity<PageResponse<LostItemResponse>> findAll(
            @RequestParam(required = false) Category category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {

        return ResponseEntity.ok(PageResponse.from(
                lostItemService.findAll(category, latestFirst(page, size))));
    }

    // 복합검색 + 페이지네이션 + 정렬
    @Operation(
            summary = "신고 복합검색 및 페이지 조회",
            description = "키워드, 유형, 카테고리, 장소, 반환 상태, 등록 날짜를 조합하여 검색합니다."
    )
    @GetMapping("/page")
    public ResponseEntity<PageResponse<LostItemResponse>>
    findAllPaged(

            @RequestParam(required = false)
            String keyword,

            @RequestParam(required = false)
            ItemType type,

            @RequestParam(required = false)
            Category category,

            @RequestParam(required = false)
            String location,

            @RequestParam(required = false)
            ItemStatus status,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate from,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate to,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "6")
            int size,

            @RequestParam(defaultValue = "createdAt,desc")
            String sort
    ) {

        // 페이지 번호 검증
        if (page < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "페이지 번호는 0 이상이어야 합니다."
            );
        }

        // 페이지 크기 검증
        if (size < 1 || size > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "페이지 크기는 1~100 사이여야 합니다."
            );
        }

        // 날짜 범위 검증
        if (from != null && to != null && from.isAfter(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "시작 날짜는 종료 날짜보다 늦을 수 없습니다."
            );
        }

        // 지원하는 날짜 범위 검증
        LocalDate minDate = LocalDate.of(1000, 1, 1);
        LocalDate maxDate = LocalDate.of(9999, 12, 30);

        if ((from != null &&
                (from.isBefore(minDate) || from.isAfter(maxDate)))
                || (to != null &&
                (to.isBefore(minDate) || to.isAfter(maxDate)))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "지원하지 않는 날짜 범위입니다."
            );
        }

        // 정렬 조건 설정
        Sort sorting;

        if ("createdAt,asc".equals(sort)) {

            sorting = Sort.by(
                    Sort.Direction.ASC,
                    "createdAt", "id"
            );

        } else if ("createdAt,desc".equals(sort)) {

            sorting = Sort.by(
                    Sort.Direction.DESC,
                    "createdAt", "id"
            );

        } else {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "지원하지 않는 정렬 조건입니다."
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                sorting
        );

        // 복합검색과 페이지네이션 동시 수행
        Page<LostItemResponse> result =
                lostItemService.searchPaged(
                        keyword,
                        type,
                        category,
                        location,
                        status,
                        from,
                        to,
                        pageable
                );

        return ResponseEntity.ok(
                PageResponse.from(result)
        );
    }

    // 내 글 목록
    @Operation(summary = "내 글 목록", description = "로그인한 사용자의 신고를 최신순으로 조회합니다.")
    @GetMapping("/my")
    public ResponseEntity<PageResponse<LostItemResponse>> findMine(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size,
            Authentication authentication) {

        return ResponseEntity.ok(PageResponse.from(
                lostItemService.findMine(authentication.getName(), latestFirst(page, size))));
    }

    // 신고 상세 조회
    @Operation(
            summary = "신고 상세 조회",
            description = "ID에 해당하는 신고를 조회합니다."
    )
    @GetMapping("/{id}")
    public ResponseEntity<LostItemResponse> findById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                lostItemService.findById(id)
        );
    }

    // 신고 등록
    @Operation(
            summary = "신고 등록",
            description = "분실 또는 습득 신고를 등록합니다."
    )
    @PostMapping
    public ResponseEntity<LostItemResponse> create(
            @Valid @RequestBody LostItemRequest request,
            Authentication authentication) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(lostItemService.create(request, authentication.getName()));
    }

    // 신고 수정
    @Operation(
            summary = "신고 수정",
            description = "신고 내용을 수정합니다."
    )
    @PutMapping("/{id}")
    public ResponseEntity<LostItemResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody LostItemRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                lostItemService.update(id, request, authentication.getName())
        );
    }

    // 신고 삭제
    @Operation(
            summary = "신고 삭제",
            description = "신고를 삭제합니다."
    )
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            Authentication authentication) {

        lostItemService.delete(id, authentication.getName());

        return ResponseEntity.noContent().build();
    }

    // 반환 처리
    @Operation(
            summary = "반환 처리",
            description = "신고 상태를 반환 완료로 변경합니다."
    )
    @PatchMapping("/{id}/return")
    public ResponseEntity<LostItemResponse> markAsReturned(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                lostItemService.markAsReturned(id, authentication.getName())
        );
    }

    // 페이지 값 검증 후 최신순 Pageable 생성
    private Pageable latestFirst(int page, int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "페이지 번호는 0 이상, 크기는 1~100이어야 합니다.");
        }

        return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
    }
}
