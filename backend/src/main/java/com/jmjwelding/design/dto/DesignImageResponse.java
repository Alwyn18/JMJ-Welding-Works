package com.jmjwelding.design.dto;

import com.jmjwelding.design.DesignImage;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DesignImageResponse {
    private Long id;
    private String imageUrl;
    private String publicId;
    private int displayOrder;

    public static DesignImageResponse from(DesignImage image) {
        return DesignImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .publicId(image.getPublicId())
                .displayOrder(image.getDisplayOrder())
                .build();
    }
}
