package com.jmjwelding.catalogue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProductImageRequest {

    @NotBlank(message = "Image URL is required")
    private String imageUrl;

    @Size(max = 255)
    private String publicId;

    @Size(max = 200)
    private String caption;

    private boolean primary = false;

    private int displayOrder = 0;
}
