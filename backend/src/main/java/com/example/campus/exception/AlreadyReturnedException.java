package com.example.campus.exception;

public class AlreadyReturnedException extends RuntimeException {

    public AlreadyReturnedException() {
        super("이미 반환 처리된 물품입니다.");
    }
}
