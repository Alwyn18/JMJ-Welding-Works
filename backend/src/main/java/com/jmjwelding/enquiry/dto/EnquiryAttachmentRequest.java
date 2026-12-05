package com.jmjwelding.enquiry.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class EnquiryAttachmentRequest {

    @NotBlank(message = "File URL is required")
    private String fileUrl;

    @Size(max = 255)
    private String publicId;

    @Size(max = 30)
    private String fileType = "IMAGE";
}
