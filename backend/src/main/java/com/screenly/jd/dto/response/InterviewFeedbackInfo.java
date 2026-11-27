package com.screenly.jd.dto.response;

import com.screenly.jd.enums.InterviewRecommendation;

import java.time.Instant;

/** N25: phiếu đánh giá phỏng vấn (chỉ góc nhìn recruiter). average = trung bình 4 tiêu chí, làm tròn 1 chữ số. */
public record InterviewFeedbackInfo(int technical, int problemSolving, int communication, int attitude, double average,
                                    InterviewRecommendation recommendation, String comment, Instant at) {
}
