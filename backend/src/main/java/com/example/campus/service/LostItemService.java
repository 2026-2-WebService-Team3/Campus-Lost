package com.example.campus.service;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.dto.LostItemResponse;
import com.example.campus.exception.LostItemNotFoundException;
import com.example.campus.entity.Category;
import com.example.campus.entity.ItemStatus;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.LostItem;
import com.example.campus.repository.LostItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class LostItemService {

    private final LostItemRepository lostItemRepository;
    private final FileStorageService fileStorageService;

    public LostItemService(LostItemRepository lostItemRepository,
                           FileStorageService fileStorageService) {
        this.lostItemRepository = lostItemRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public List<LostItemResponse> findAll(Category category) {

        List<LostItem> items = category == null
                ? lostItemRepository.findAll()
                : lostItemRepository.findByCategory(category);

        return items.stream()
                .map(LostItemResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LostItemResponse findById(Long id) {
        return LostItemResponse.from(getLostItem(id));
    }

    @Transactional
    public LostItemResponse create(LostItemRequest request) {

        LostItem newLostItem = lostItemRepository.save(new LostItem(normalize(request)));

        return LostItemResponse.from(newLostItem);
    }

    @Transactional
    public LostItemResponse update(
            Long id, LostItemRequest request) {

        LostItem lostItem = getLostItem(id);

        lostItem.update(normalize(request));
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
    }

    @Transactional
    public void delete(Long id) {

        lostItemRepository.findById(id).ifPresent(lostItem -> {
            lostItemRepository.delete(lostItem);
            // flush로 DELETE SQL이 성공한 뒤 파일을 삭제
            // 한계: 커밋 전 삭제라서, 이후 파일 삭제나 커밋이 실패하면 DB는 롤백되지만 지운 파일은 복구되지 않음
            lostItemRepository.flush();
            lostItem.getAttachmentList().forEach(fileStorageService::deleteIfExists);
        });
    }

    @Transactional
    public LostItemResponse markAsReturned(Long id) {

        LostItem lostItem = getLostItem(id);

        lostItem.markAsReturned();
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
    }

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
                    .findByTypeAndCategory(
                            type, category);
        } else if (hasText(keyword)) {

            items = lostItemRepository
                    .findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                            keyword.trim(), keyword.trim());
        } else if (type != null) {

            items = lostItemRepository.findByType(type);
        } else if (category != null) {

            items = lostItemRepository.findByCategory(category);
        } else if (hasText(location)) {

            items = lostItemRepository
                    .findByLocationContainingIgnoreCase(location.trim());
        } else if (status != null) {

            items = lostItemRepository.findByStatus(status);
        } else {

            items = lostItemRepository.findAll();
        }


        return items.stream()

                .filter(item ->
                        !hasText(keyword)
                                || containsIgnoreCase(item.getTitle(), keyword)
                                || containsIgnoreCase(item.getDescription(), keyword))

                .filter(item ->
                        type == null
                                || item.getType() == type)

                .filter(item ->
                        category == null
                                || item.getCategory() == category)

                .filter(item ->
                        !hasText(location)
                                || containsIgnoreCase(item.getLocation(), location))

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
                        new LostItemNotFoundException(id)
                );
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private boolean containsIgnoreCase(
            String text, String keyword) {
        return text.toLowerCase(Locale.ROOT)
                .contains(keyword.trim().toLowerCase(Locale.ROOT));
    }

    private LostItemRequest normalize(LostItemRequest request) {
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