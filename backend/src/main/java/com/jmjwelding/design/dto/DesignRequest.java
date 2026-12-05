package com.jmjwelding.design.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class DesignRequest {

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    private Long materialId;

    private String materialCode;

    @NotBlank(message = "Design title is required")
    @Size(max = 150)
    private String title;

    private String description;

    @Size(max = 80)
    private String designStyle;

    @Size(max = 100)
    private String approximateSize;

    @Size(max = 120)
    private String locationArea;

    private LocalDate completionDate;

    private Boolean completedProject = false;

    private Boolean customerConsent = false;

    private Boolean featured = false;

    private Boolean published = true;

    @Valid
    private List<DesignImageRequest> images;
}
