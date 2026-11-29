package com.screenly.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Invalid message key", HttpStatus.BAD_REQUEST),
    USER_EXISTED(1002, "User already exists with this email", HttpStatus.BAD_REQUEST),
    USER_NOT_FOUND(1003, "User not found", HttpStatus.NOT_FOUND),
    UNAUTHENTICATED(1004, "Unauthenticated. Please login again", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1005, "You do not have permission to access this resource", HttpStatus.FORBIDDEN),
    INVALID_CREDENTIALS(1006, "Invalid email or password", HttpStatus.BAD_REQUEST),
    TOKEN_EXPIRED(1007, "Token has expired", HttpStatus.UNAUTHORIZED),
    TOKEN_INVALID(1008, "Invalid token signature or format", HttpStatus.UNAUTHORIZED),
    FILE_TOO_LARGE(1009, "File size exceeds the 5MB limit", HttpStatus.BAD_REQUEST),
    INVALID_FILE_TYPE(1010, "Only PDF and DOCX files are allowed", HttpStatus.BAD_REQUEST),
    FILE_STORAGE_ERROR(1011, "Failed to store uploaded file", HttpStatus.INTERNAL_SERVER_ERROR),
    RESUME_NOT_FOUND(1012, "Resume not found", HttpStatus.NOT_FOUND),
    JD_NOT_FOUND(1013, "Job description not found", HttpStatus.NOT_FOUND),
    TASK_NOT_FOUND(1014, "Processing task not found", HttpStatus.NOT_FOUND),
    SCREENING_NOT_FOUND(1015, "Screening not found", HttpStatus.NOT_FOUND),
    SCREENING_ITEM_NOT_FOUND(1016, "Screening item not found", HttpStatus.NOT_FOUND),
    RATE_LIMIT_EXCEEDED(1017, "Rate limit exceeded. Please try again later", HttpStatus.TOO_MANY_REQUESTS),
    AI_PROCESSING_ERROR(1018, "Failed to extract or analyze content with AI", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_INPUT(1019, "Invalid request input", HttpStatus.BAD_REQUEST),
    MATCH_NOT_FOUND(1020, "Match result not found", HttpStatus.NOT_FOUND),
    APPLICATION_NOT_FOUND(1021, "Job application not found", HttpStatus.NOT_FOUND),
    INCORRECT_PASSWORD(1022, "Current password is incorrect", HttpStatus.BAD_REQUEST),
    RESUME_TEXT_UNREADABLE(1023, "Could not read usable text from the resume file", HttpStatus.UNPROCESSABLE_ENTITY),
    NOTIFICATION_NOT_FOUND(1024, "Notification not found", HttpStatus.NOT_FOUND),
    OFFER_NOT_FOUND(1025, "Offer not found", HttpStatus.NOT_FOUND),
    // N7
    RESET_TOKEN_INVALID(1027, "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.", HttpStatus.BAD_REQUEST),
    FEATURE_DISABLED(1028, "Chức năng này chưa được cấu hình trên máy chủ.", HttpStatus.SERVICE_UNAVAILABLE),
    EMAIL_SEND_FAILED(1029, "Không gửi được email. Kiểm tra địa chỉ người nhận hoặc cấu hình SMTP.", HttpStatus.BAD_GATEWAY),
    /** N22: Gemini báo hết hạn mức gói miễn phí trong ngày (429 RESOURCE_EXHAUSTED, per day). */
    AI_QUOTA_EXHAUSTED(1026, "AI đã hết lượt miễn phí hôm nay. Hạn mức Gemini mở lại sau nửa đêm giờ Mỹ (khoảng 14:00–15:00 giờ Việt Nam).", HttpStatus.TOO_MANY_REQUESTS);

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }
}
