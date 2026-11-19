package com.screenly.jd.dto.response;

import com.screenly.jd.enums.JobApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/** N18b: bảng pipeline của một tin tuyển dụng, một cột cho mỗi bước (theo thứ tự pipeline, REJECTED cuối). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PipelineBoardResponse {

    private Long jdId;
    private String jdTitle;
    private long total;
    private List<Column> columns;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Column {
        private JobApplicationStatus status;
        private int count;
        /** Lâu nhất ở bước này trước (để thấy ngay thẻ bị kẹt). */
        private List<JobApplicationResponse> cards;
    }
}
