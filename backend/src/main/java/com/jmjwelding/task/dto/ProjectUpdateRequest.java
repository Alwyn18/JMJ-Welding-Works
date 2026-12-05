package com.jmjwelding.task.dto;

import com.jmjwelding.task.ProjectUpdateType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectUpdateRequest {

    @NotNull(message = "Order ID is required")
    private Long orderId;

    private Long taskId;

    private ProjectUpdateType updateType = ProjectUpdateType.PROGRESS;

    private String message;

    private String photoUrl;

    @Size(max = 255)
    private String publicId;

    private Boolean visibleToCustomer = false;
}
