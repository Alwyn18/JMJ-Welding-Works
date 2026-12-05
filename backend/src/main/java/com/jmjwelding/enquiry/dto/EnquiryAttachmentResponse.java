package com.jmjwelding.enquiry.dto;

import com.jmjwelding.enquiry.EnquiryAttachment;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class EnquiryAttachmentResponse {
    private Long id;
    private String fileUrl;
    private String publicId;
    private String fileType;
    private Instant createdAt;

    public static EnquiryAttachmentResponse from(EnquiryAttachment att) {
        return EnquiryAttachmentResponse.builder()
                .id(att.getId())
                .fileUrl(att.getFileUrl())
                .publicId(att.getPublicId())
                .fileType(att.getFileType())
                .createdAt(att.getCreatedAt())
                .build();
    }
}
