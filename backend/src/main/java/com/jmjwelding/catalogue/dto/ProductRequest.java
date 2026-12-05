package com.jmjwelding.catalogue.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Data
public class ProductRequest {

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    @NotBlank(message = "Product name is required")
    @Size(max = 150)
    private String name;

    @Size(max = 180)
    private String nameKn;

    @Size(max = 180)
    private String slug;

    private String description;

    @Size(max = 200)
    private String dimensionGuidance;

    private Map<String, Object> customizationOptions = new LinkedHashMap<>();

    private List<String> finishingOptions = new ArrayList<>();

    private Boolean featured = false;

    private Boolean visible = true;

    private List<Long> materialIds = new ArrayList<>();

    private List<String> materialCodes = new ArrayList<>();

    @Valid
    private List<ProductImageRequest> images;
}
