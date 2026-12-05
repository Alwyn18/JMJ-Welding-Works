package com.jmjwelding.task.dto;

import com.jmjwelding.task.ProjectUpdate;
import com.jmjwelding.task.ProjectUpdateType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class ProjectUpdateResponse {
    private Long id;
    private Long orderId;
    private Long taskId;
    private Long updatedById;
    private String updatedByName;
    private ProjectUpdateType updateType;
    private String message;
    private String photoUrl;
    private String publicId;
    private boolean visibleToCustomer;
    private Instant createdAt;

    public static ProjectUpdateResponse from(ProjectUpdate u) {
        return ProjectUpdateResponse.builder()
                .id(u.getId())
                .orderId(u.getOrder().getId())
                .taskId(u.getTask() != null ? u.getTask().getId() : null)
                .updatedById(u.getUpdatedBy().getId())
                .updatedByName(u.getUpdatedBy().getFullName())
                .updateType(u.getUpdateType())
                .message(u.getMessage())
                .photoUrl(u.getPhotoUrl())
                .publicId(u.getPublicId())
                .visibleToCustomer(u.isVisibleToCustomer())
                .createdAt(u.getCreatedAt())
                .build();
    }
}
