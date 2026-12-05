package com.example.campus.exception;

public class DuplicateUsernameException extends RuntimeException {
    public DuplicateUsernameException(String message) {
        super("이미 사용중인 이름입니다: " + message);
    }
}
