package com.jmjwelding.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ProjectTaskRequest {

    @NotNull(message = "Order ID is required")
    private Long orderId;

    private Long assignedWorkerId;

    private Long assignedBatchId;

    @NotBlank(message = "Task title is required")
    @Size(max = 160)
    private String title;

    private String ownerInstructions;

    private LocalDate dueDate;
}
