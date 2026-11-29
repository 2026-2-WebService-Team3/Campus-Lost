package com.example.campus.exception;

public record ApiError(
        String code,
        String message
) {
}
