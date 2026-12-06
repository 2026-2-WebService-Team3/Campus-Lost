package com.example.campus.service;

import com.example.campus.dto.AttachmentFile;
import com.example.campus.dto.AttachmentResponse;
import com.example.campus.exception.AttachmentNotFoundException;
import com.example.campus.exception.LostItemNotFoundException;
import com.example.campus.entity.Attachment;
import com.example.campus.entity.LostItem;
import com.example.campus.repository.AttachmentRepository;
import com.example.campus.repository.LostItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AttachmentService {

    private final LostItemRepository lostItemRepository;
    private final AttachmentRepository attachmentRepository;
    private final FileStorageService fileStorageService;

    @Transactional
    public List<AttachmentResponse> upload(Long itemId, List<MultipartFile> files, String username) {
        LostItem lostItem = lostItemRepository.findById(itemId)
                .orElseThrow(() -> new LostItemNotFoundException(itemId));

        if (!lostItem.isWrittenBy(username)) {
            throw new AccessDeniedException("본인의 글이 아닙니다.");
        }

        List<Attachment> created = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                if (file.isEmpty()) {
                    continue;
                }
                Attachment attachment = fileStorageService.store(file);
                created.add(attachment);
                lostItem.addAttachment(attachment);
                attachmentRepository.save(attachment);
            }
            if (created.isEmpty()) {
                throw new IllegalArgumentException("업로드할 파일이 없습니다.");
            }
            attachmentRepository.flush();
        } catch (RuntimeException e) {
            // 하나라도 실패하면 이번 요청에서 저장한 파일을 삭제
            // 정리 중 삭제가 실패해도 원래 예외를 유지하고 나머지 파일을 계속 삭제
            created.forEach(attachment -> {
                try {
                    fileStorageService.deleteIfExists(attachment);
                } catch (RuntimeException ignored) {
                }
            });
            throw e;
        }

        return created.stream()
                .map(AttachmentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AttachmentFile load(Long id) {
        Attachment attachment = attachmentRepository.findById(id)
                .orElseThrow(() -> new AttachmentNotFoundException(id));

        return new AttachmentFile(
                attachment.getOriginalFilename(),
                attachment.getContentType(),
                fileStorageService.load(attachment));
    }
}
