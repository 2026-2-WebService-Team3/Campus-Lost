package com.example.campus.exception;

public class AttachmentNotFoundException extends RuntimeException {

    public AttachmentNotFoundException(String message) {
        super(message);
    }

    public AttachmentNotFoundException(Long id) {
        super("첨부파일이 없습니다. ID: " + id);
    }
}
