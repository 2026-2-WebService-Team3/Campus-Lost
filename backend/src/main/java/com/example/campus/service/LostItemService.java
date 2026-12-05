
package com.example.campus.service;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.dto.LostItemResponse;
import com.example.campus.exception.LostItemNotFoundException;
import com.example.campus.entity.Category;
import com.example.campus.entity.ItemStatus;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.LostItem;
import com.example.campus.repository.LostItemRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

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

    // 기존 전체 신고 조회 및 카테고리 검색
    @Transactional(readOnly = true)
    public List<LostItemResponse> findAll(Category category) {

        List<LostItem> items = category == null
                ? lostItemRepository.findAll()
                : lostItemRepository.findByCategory(category);

        return items.stream()
                .map(LostItemResponse::from)
                .toList();
    }

    // 신규: 페이지네이션 및 카테고리 검색
    @Transactional(readOnly = true)
    public Page<LostItemResponse> findAllPaged(
            Category category,
            Pageable pageable) {

        Page<LostItem> items;

        if (category == null) {
            items = lostItemRepository.findAll(pageable);
        } else {
            items = lostItemRepository.findByCategory(
                    category, pageable);
        }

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

            // DELETE SQL이 성공한 뒤 첨부파일 삭제
            // 이후 트랜잭션이 롤백되더라도
            // 이미 삭제된 파일은 복구되지 않을 수 있음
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

    // 기존 검색 기능
    // 다음 Commit에서 Specification 기반 검색으로 개선 예정
    @Transactional(readOnly = true)
    public List<LostItemResponse> search(
            String keyword,
            ItemType type,
            Category category,
            String location,
            ItemStatus status) {

        List<LostItem> items;

        if (type != null && category != null) {

            items = lostItemRepository
                    .findByTypeAndCategory(type, category);

        } else if (hasText(keyword)) {

            items = lostItemRepository
                    .findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                            keyword.trim(),
                            keyword.trim());

        } else if (type != null) {

            items = lostItemRepository.findByType(type);

        } else if (category != null) {

            items = lostItemRepository.findByCategory(category);

        } else if (hasText(location)) {

            items = lostItemRepository
                    .findByLocationContainingIgnoreCase(
                            location.trim());

        } else if (status != null) {

            items = lostItemRepository.findByStatus(status);

        } else {

            items = lostItemRepository.findAll();
        }

        return items.stream()

                .filter(item ->
                        !hasText(keyword)
                                || containsIgnoreCase(
                                item.getTitle(), keyword)
                                || containsIgnoreCase(
                                item.getDescription(), keyword))

                .filter(item ->
                        type == null
                                || item.getType() == type)

                .filter(item ->
                        category == null
                                || item.getCategory() == category)

                .filter(item ->
                        !hasText(location)
                                || containsIgnoreCase(
                                item.getLocation(), location))

                .filter(item ->
                        status == null
                                || item.getStatus() == status)

                .map(LostItemResponse::from)
                .toList();
    }

    // 신고 존재 여부 확인
    private LostItem getLostItem(Long id) {

        return lostItemRepository.findById(id)
                .orElseThrow(() ->
                        new LostItemNotFoundException(id));
    }

    // 문자열 존재 여부 확인
    private boolean hasText(String value) {

        return value != null && !value.isBlank();
    }

    // 대소문자를 구분하지 않는 문자열 검색
    private boolean containsIgnoreCase(
            String text,
            String keyword) {

        return text.toLowerCase(Locale.ROOT)
                .contains(
                        keyword.trim()
                                .toLowerCase(Locale.ROOT));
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
