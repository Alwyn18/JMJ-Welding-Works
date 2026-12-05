package com.jmjwelding.design.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DesignImageRequest {

    @NotBlank(message = "Image URL is required")
    private String imageUrl;

    @Size(max = 255)
    private String publicId;

    private int displayOrder = 0;
}
