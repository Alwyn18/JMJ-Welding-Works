package com.jmjwelding.material.dto;

import com.jmjwelding.material.Material;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class MaterialResponse {
    private Long id;
    private String code;
    private String name;
    private String grade;
    private String description;
    private String typicalApplications;
    private String corrosionNotes;
    private List<String> finishingOptions;
    private boolean active;
    private Instant updatedAt;

    public static MaterialResponse from(Material m) {
        return MaterialResponse.builder()
                .id(m.getId())
                .code(m.getCode())
                .name(m.getName())
                .grade(m.getGrade())
                .description(m.getDescription())
                .typicalApplications(m.getTypicalApplications())
                .corrosionNotes(m.getCorrosionNotes())
                .finishingOptions(m.getFinishingOptions() == null ? List.of() : m.getFinishingOptions())
                .active(m.isActive())
                .updatedAt(m.getUpdatedAt())
                .build();
    }
}
