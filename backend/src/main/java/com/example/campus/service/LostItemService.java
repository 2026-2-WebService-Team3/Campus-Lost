
package com.example.campus.service;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.dto.LostItemResponse;
import com.example.campus.exception.LostItemNotFoundException;

import com.example.campus.entity.Category;
import com.example.campus.entity.ItemStatus;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.LostItem;

import com.example.campus.repository.LostItemRepository;
import com.example.campus.repository.LostItemSpecification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class LostItemService {

    private final LostItemRepository lostItemRepository;
    private final FileStorageService fileStorageService;

    public LostItemService(
            LostItemRepository lostItemRepository,
            FileStorageService fileStorageService) {

        this.lostItemRepository = lostItemRepository;
        this.fileStorageService = fileStorageService;
    }

    // 기존 전체 조회 및 카테고리 검색
    @Transactional(readOnly = true)
    public List<LostItemResponse> findAll(Category category) {

        List<LostItem> items = category == null
                ? lostItemRepository.findAll()
                : lostItemRepository.findByCategory(category);

        return items.stream()
                .map(LostItemResponse::from)
                .toList();
    }

    // 기존 페이지네이션 조회
    @Transactional(readOnly = true)
    public Page<LostItemResponse> findAllPaged(
            Category category,
            Pageable pageable) {

        Page<LostItem> items = category == null
                ? lostItemRepository.findAll(pageable)
                : lostItemRepository.findByCategory(
                category, pageable);

        return items.map(LostItemResponse::from);
    }

    // 개별 신고 조회
    @Transactional(readOnly = true)
    public LostItemResponse findById(Long id) {

        return LostItemResponse.from(getLostItem(id));
    }

    // 신고 등록
    @Transactional
    public LostItemResponse create(LostItemRequest request) {

        LostItem newLostItem = lostItemRepository.save(
                new LostItem(normalize(request))
        );

        return LostItemResponse.from(newLostItem);
    }

    // 신고 수정
    @Transactional
    public LostItemResponse update(
            Long id,
            LostItemRequest request) {

        LostItem lostItem = getLostItem(id);

        lostItem.update(normalize(request));
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
    }

    // 신고 삭제
    @Transactional
    public void delete(Long id) {

        lostItemRepository.findById(id).ifPresent(lostItem -> {

            lostItemRepository.delete(lostItem);

            // DELETE SQL 실행 후 첨부파일 삭제
            // 트랜잭션 롤백 시 삭제된 파일은 복구되지 않을 수 있음
            lostItemRepository.flush();

            lostItem.getAttachmentList()
                    .forEach(fileStorageService::deleteIfExists);
        });
    }

    // 반환 처리
    @Transactional
    public LostItemResponse markAsReturned(Long id) {

        LostItem lostItem = getLostItem(id);

        lostItem.markAsReturned();
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
    }


    // Specification 기반 검색으로 변경
    @Transactional(readOnly = true)
    public List<LostItemResponse> search(
            String keyword,
            ItemType type,
            Category category,
            String location,
            ItemStatus status) {

        Specification<LostItem> specification =
                LostItemSpecification.search(
                        keyword,
                        type,
                        category,
                        location,
                        status,
                        null,
                        null
                );

        return lostItemRepository.findAll(specification)
                .stream()
                .map(LostItemResponse::from)
                .toList();
    }

    // 신규: 복합검색 + 페이지네이션
    @Transactional(readOnly = true)
    public Page<LostItemResponse> searchPaged(
            String keyword,
            ItemType type,
            Category category,
            String location,
            ItemStatus status,
            LocalDate from,
            LocalDate to,
            Pageable pageable) {

        Specification<LostItem> specification =
                LostItemSpecification.search(
                        keyword,
                        type,
                        category,
                        location,
                        status,
                        from,
                        to
                );

        Page<LostItem> items =
                lostItemRepository.findAll(
                        specification,
                        pageable
                );

        return items.map(LostItemResponse::from);
    }

    // 신고 존재 여부 확인
    private LostItem getLostItem(Long id) {

        return lostItemRepository.findById(id)
                .orElseThrow(() ->
                        new LostItemNotFoundException(id));
    }

    // 입력값 공백 제거
    private LostItemRequest normalize(
            LostItemRequest request) {

        return new LostItemRequest(
                request.title().strip(),
                request.description().strip(),
                request.type(),
                request.category(),
                request.location().strip(),
                request.contact().strip()
        );
    }
}
