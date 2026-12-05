package com.jmjwelding.design.dto;

import com.jmjwelding.catalogue.dto.CategoryResponse;
import com.jmjwelding.design.Design;
import com.jmjwelding.material.dto.MaterialResponse;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class DesignResponse {
    private Long id;
    private String title;
    private String description;
    private String designStyle;
    private String approximateSize;
    private String locationArea;
    private LocalDate completionDate;
    private boolean completedProject;
    private boolean customerConsent;
    private boolean featured;
    private boolean published;
    private CategoryResponse category;
    private MaterialResponse material;
    private String coverImageUrl;
    private List<DesignImageResponse> images;
    private Instant createdAt;
    private Instant updatedAt;

    public static DesignResponse from(Design design) {
        List<DesignImageResponse> imageResponses = design.getImages() == null
                ? List.of()
                : design.getImages().stream().map(DesignImageResponse::from).toList();

        return DesignResponse.builder()
                .id(design.getId())
                .title(design.getTitle())
                .description(design.getDescription())
                .designStyle(design.getDesignStyle())
                .approximateSize(design.getApproximateSize())
                .locationArea(design.getLocationArea())
                .completionDate(design.getCompletionDate())
                .completedProject(design.isCompletedProject())
                .customerConsent(design.isCustomerConsent())
                .featured(design.isFeatured())
                .published(design.isPublished())
                .category(CategoryResponse.from(design.getCategory()))
                .material(design.getMaterial() != null ? MaterialResponse.from(design.getMaterial()) : null)
                .coverImageUrl(imageResponses.isEmpty() ? null : imageResponses.get(0).getImageUrl())
                .images(imageResponses)
                .createdAt(design.getCreatedAt())
                .updatedAt(design.getUpdatedAt())
                .build();
    }
}
