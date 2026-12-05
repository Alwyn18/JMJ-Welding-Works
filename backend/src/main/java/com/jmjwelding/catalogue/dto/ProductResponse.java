package com.jmjwelding.catalogue.dto;

import com.jmjwelding.catalogue.Product;
import com.jmjwelding.material.dto.MaterialResponse;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class ProductResponse {
    private Long id;
    private String name;
    private String nameKn;
    private String slug;
    private String description;
    private String dimensionGuidance;
    private Map<String, Object> customizationOptions;
    private List<String> finishingOptions;
    private boolean featured;
    private boolean visible;
    private CategoryResponse category;
    private List<MaterialResponse> materials;
    private String primaryImageUrl;
    private List<ProductImageResponse> images;
    private Instant createdAt;
    private Instant updatedAt;

    public static ProductResponse from(Product product) {
        List<ProductImageResponse> imageResponses = product.getImages() == null
                ? List.of()
                : product.getImages().stream().map(ProductImageResponse::from).toList();

        String primaryUrl = imageResponses.stream()
                .filter(ProductImageResponse::isPrimary)
                .map(ProductImageResponse::getImageUrl)
                .findFirst()
                .orElse(imageResponses.isEmpty() ? null : imageResponses.get(0).getImageUrl());

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .nameKn(product.getNameKn())
                .slug(product.getSlug())
                .description(product.getDescription())
                .dimensionGuidance(product.getDimensionGuidance())
                .customizationOptions(product.getCustomizationOptions() == null ? Map.of() : product.getCustomizationOptions())
                .finishingOptions(product.getFinishingOptions() == null ? List.of() : product.getFinishingOptions())
                .featured(product.isFeatured())
                .visible(product.isVisible())
                .category(CategoryResponse.from(product.getCategory()))
                .materials(product.getMaterials() == null
                        ? List.of()
                        : product.getMaterials().stream().map(MaterialResponse::from).toList())
                .primaryImageUrl(primaryUrl)
                .images(imageResponses)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}
