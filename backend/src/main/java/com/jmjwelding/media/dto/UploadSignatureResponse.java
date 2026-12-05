package com.jmjwelding.media.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UploadSignatureResponse {
    private String cloudName;
    private String apiKey;
    private long timestamp;
    private String folder;
    private String signature;
    private String uploadUrl;
}
