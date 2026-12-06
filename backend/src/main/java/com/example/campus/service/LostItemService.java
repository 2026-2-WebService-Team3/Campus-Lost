
package com.example.campus.service;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.dto.LostItemResponse;
import com.example.campus.exception.LostItemNotFoundException;

import com.example.campus.entity.Category;
import com.example.campus.entity.ItemStatus;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.LostItem;
import com.example.campus.entity.Member;

import com.example.campus.repository.LostItemRepository;
import com.example.campus.repository.MemberRepository;
import com.example.campus.repository.LostItemSpecification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class LostItemService {

    private final LostItemRepository lostItemRepository;
    private final FileStorageService fileStorageService;
    private final MemberRepository memberRepository;

    public LostItemService(
            LostItemRepository lostItemRepository,
            FileStorageService fileStorageService,
            MemberRepository memberRepository) {

        this.lostItemRepository = lostItemRepository;
        this.fileStorageService = fileStorageService;
        this.memberRepository = memberRepository;
    }

    // 전체 및 카테고리별 목록
    @Transactional(readOnly = true)
    public Page<LostItemResponse> findAll(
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
    public LostItemResponse create(LostItemRequest request, String username) {

        Member writer = memberRepository.findByUsername(username)
                .orElseThrow(() -> new AccessDeniedException("존재하지 않는 회원입니다."));

        LostItem newLostItem = lostItemRepository.save(
                new LostItem(normalize(request), writer)
        );

        return LostItemResponse.from(newLostItem);
    }

    // 신고 수정
    @Transactional
    public LostItemResponse update(
            Long id,
            LostItemRequest request,
            String username) {

        LostItem lostItem = getLostItem(id);
        checkWriter(lostItem, username);

        lostItem.update(normalize(request));
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
    }

    // 신고 삭제
    @Transactional
    public void delete(Long id, String username) {

        lostItemRepository.findById(id).ifPresent(lostItem -> {

            checkWriter(lostItem, username);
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
    public LostItemResponse markAsReturned(Long id, String username) {

        LostItem lostItem = getLostItem(id);
        checkWriter(lostItem, username);

        lostItem.markAsReturned();
        lostItemRepository.flush();

        return LostItemResponse.from(lostItem);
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

    // 내 글 목록
    @Transactional(readOnly = true)
    public Page<LostItemResponse> findMine(String username, Pageable pageable) {

        return lostItemRepository.findByWriterUsername(username, pageable)
                .map(LostItemResponse::from);
    }

    // 작성자가 아니면 403
    private void checkWriter(LostItem lostItem, String username) {

        if (!lostItem.isWrittenBy(username)) {
            throw new AccessDeniedException("본인의 글이 아닙니다.");
        }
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
