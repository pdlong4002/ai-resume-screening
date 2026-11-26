package com.screenly.jd.dto.request;

import com.screenly.jd.enums.InterviewMode;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** N20: đặt / sửa lịch phỏng vấn. location = địa chỉ hoặc link họp; message = lời nhắn ứng viên thấy. */
public record ScheduleInterviewRequest(
        @NotNull(message = "Interview time is required") @Future(message = "Interview time must be in the future") Instant at,
        @NotNull(message = "Interview mode is required") InterviewMode mode,
        @Size(max = 500, message = "Location must be at most 500 characters") String location,
        @Size(max = 1000, message = "Message must be at most 1000 characters") String message
) {
}
