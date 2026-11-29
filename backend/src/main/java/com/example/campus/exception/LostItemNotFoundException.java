package com.example.campus.exception;

public class LostItemNotFoundException extends RuntimeException {

    public LostItemNotFoundException(Long id) {
        super("신고를 찾을 수 없습니다. ID: " + id);
    }
}
