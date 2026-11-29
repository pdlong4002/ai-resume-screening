package com.screenly.jd.dto;

import com.screenly.jd.enums.EmploymentType;
import com.screenly.jd.enums.JobLevel;
import com.screenly.jd.enums.WorkMode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * N36: thông tin tin tuyển dụng do recruiter điền (mọi trường đều không bắt buộc). Dùng cho request tạo / sửa và response.
 * companyName trống = lấy "Công ty" trong hồ sơ người đăng; lương VND / tháng, trống = thỏa thuận; hạn nộp tính cả ngày đó.
 */
public record JdPostingDetails(
        @Size(max = 255) String companyName,
        @Size(max = 255) String location,
        WorkMode workMode,
        EmploymentType employmentType,
        JobLevel jobLevel,
        @Min(0) Long salaryMin,
        @Min(0) Long salaryMax,
        LocalDate applicationDeadline,
        @Min(1) @Max(999) Integer headcount
) {
}
