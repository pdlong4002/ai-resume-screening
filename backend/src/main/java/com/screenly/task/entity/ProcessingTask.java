package com.screenly.task.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.task.enums.TaskStatus;
import com.screenly.task.enums.TaskType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "processing_tasks", indexes = {
        @Index(name = "idx_tasks_owner_status", columnList = "owner_id, status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProcessingTask extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 50)
    private TaskType type;

    @Column(name = "ref_id", nullable = false)
    private Long refId;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private TaskStatus status = TaskStatus.PENDING;

    @Column(name = "attempts", nullable = false)
    @Builder.Default
    private int attempts = 0;

    /** Tổng số mục cần xử lý (batch); null với task đơn lẻ (G29) */
    @Column(name = "progress_total")
    private Integer progressTotal;

    /** Số mục đã xử lý xong, gồm cả mục lỗi */
    @Column(name = "progress_done")
    private Integer progressDone;

    /** Số mục bị lỗi */
    @Column(name = "progress_failed")
    private Integer progressFailed;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;
}
