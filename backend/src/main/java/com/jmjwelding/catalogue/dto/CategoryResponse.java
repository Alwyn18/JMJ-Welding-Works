package com.jmjwelding.catalogue.dto;

import com.jmjwelding.catalogue.ProductCategory;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CategoryResponse {
    private Long id;
    private String name;
    private String nameKn;
    private String slug;
    private String description;
    private String iconUrl;
    private int displayOrder;
    private boolean active;

    public static CategoryResponse from(ProductCategory category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .nameKn(category.getNameKn())
                .slug(category.getSlug())
                .description(category.getDescription())
                .iconUrl(category.getIconUrl())
                .displayOrder(category.getDisplayOrder())
                .active(category.isActive())
                .build();
    }
}
