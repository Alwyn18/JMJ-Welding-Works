package com.jmjwelding.task.dto;

import com.jmjwelding.order.Order;
import com.jmjwelding.task.ProjectTask;
import com.jmjwelding.task.TaskStatus;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

@Data
@Builder
public class ProjectTaskResponse {
    private Long id;
    private Long orderId;
    private String orderNumber;
    private String orderTitle;
    private String customerName;
    private String customerMobile;
    private Map<String, Object> approvedSpecifications;
    private Long assignedWorkerId;
    private String assignedWorkerName;
    private Long assignedBatchId;
    private String assignedBatchCode;
    private String assignedBatchName;
    private String title;
    private String ownerInstructions;
    private TaskStatus status;
    private LocalDate dueDate;
    private Instant startedAt;
    private Instant completedAt;
    private Instant createdAt;
    private Instant updatedAt;

    public static ProjectTaskResponse from(ProjectTask task) {
        return from(task, false);
    }

    public static ProjectTaskResponse from(ProjectTask task, boolean redactPricing) {
        Order order = task.getOrder();
        Map<String, Object> specs = order.getApprovedSpecifications() == null
                ? Map.of()
                : new java.util.LinkedHashMap<>(order.getApprovedSpecifications());
        if (redactPricing) {
            specs.remove("pricingBasis");
            specs.remove("quotationVersion");
        }
        return ProjectTaskResponse.builder()
                .id(task.getId())
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .orderTitle(order.getEnquiry().getTitle())
                .customerName(order.getCustomer().getFullName())
                .customerMobile(order.getCustomer().getMobileNumber())
                .approvedSpecifications(specs)
                .assignedWorkerId(task.getAssignedWorker() != null ? task.getAssignedWorker().getId() : null)
                .assignedWorkerName(task.getAssignedWorker() != null ? task.getAssignedWorker().getFullName() : null)
                .assignedBatchId(task.getAssignedBatch() != null ? task.getAssignedBatch().getId() : null)
                .assignedBatchCode(task.getAssignedBatch() != null ? task.getAssignedBatch().getBatchCode() : null)
                .assignedBatchName(task.getAssignedBatch() != null ? task.getAssignedBatch().getName() : null)
                .title(task.getTitle())
                .ownerInstructions(task.getOwnerInstructions())
                .status(task.getStatus())
                .dueDate(task.getDueDate())
                .startedAt(task.getStartedAt())
                .completedAt(task.getCompletedAt())
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
