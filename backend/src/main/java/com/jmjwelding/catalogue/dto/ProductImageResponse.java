package com.jmjwelding.catalogue.dto;

import com.jmjwelding.catalogue.ProductImage;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProductImageResponse {
    private Long id;
    private String imageUrl;
    private String publicId;
    private String caption;
    private boolean primary;
    private int displayOrder;

    public static ProductImageResponse from(ProductImage image) {
        return ProductImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .publicId(image.getPublicId())
                .caption(image.getCaption())
                .primary(image.isPrimary())
                .displayOrder(image.getDisplayOrder())
                .build();
    }
}
