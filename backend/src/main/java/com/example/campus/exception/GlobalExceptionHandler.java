package com.example.campus.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // @Valid 검증 실패 → 400
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .collect(Collectors.joining(", "));
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ApiError("VALIDATION_FAILED", message));
    }

    // 유효하지 않은 JSON(문법 오류, 타입 불일치 등) → 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleInvalidJson(HttpMessageNotReadableException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ApiError("INVALID_JSON", "요청 본문(JSON) 형식이 올바르지 않습니다."));
    }

    // 없는 신고 ID → 404
    @ExceptionHandler(LostItemNotFoundException.class)
    public ResponseEntity<ApiError> handleNotFound(LostItemNotFoundException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(new ApiError("LOST_ITEM_NOT_FOUND", ex.getMessage()));
    }

    // 없는 첨부파일 → 404
    @ExceptionHandler(AttachmentNotFoundException.class)
    public ResponseEntity<ApiError> handleAttachmentNotFound(AttachmentNotFoundException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(new ApiError("ATTACHMENT_NOT_FOUND", ex.getMessage()));
    }

    // 이미 반환된 신고 → 409
    @ExceptionHandler(AlreadyReturnedException.class)
    public ResponseEntity<ApiError> handleAlreadyReturned(AlreadyReturnedException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ApiError("ALREADY_RETURNED", ex.getMessage()));
    }

    // 이미 사용 중인 username → 409
    @ExceptionHandler(DuplicateUsernameException.class)
    public ResponseEntity<ApiError> handleDuplicateUsername(DuplicateUsernameException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ApiError("DUPLICATE_USERNAME", ex.getMessage()));
    }

    // 로그인 실패 → 401
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> handleLoginFailed(AuthenticationException ex) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(new ApiError("LOGIN_FAILED", "아이디 또는 비밀번호가 올바르지 않습니다."));
    }

    // 파일 검증 실패 등 잘못된 요청 → 400
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ApiError("BAD_REQUEST", ex.getMessage()));
    }

    // 경로·쿼리 파라미터 타입 불일치 → 400
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ApiError("INVALID_PARAMETER", ex.getName() + ": 요청 값의 형식이 올바르지 않습니다."));
    }

    // 업로드 용량 초과 → 413
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiError> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        return ResponseEntity
                .status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(new ApiError("FILE_TOO_LARGE", "파일은 10MB, 요청 전체는 30MB 이하여야 합니다."));
    }

    // ResponseStatusException(미리보기 415, 파일 저장·삭제 500)
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiError> handleResponseStatus(ResponseStatusException ex) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        return ResponseEntity
                .status(status)
                .body(new ApiError(status.name(), ex.getReason()));
    }
}
