package com.jmjwelding.enquiry.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Data
public class EnquiryRequest {

    private Long productId;

    private Long referenceDesignId;

    private Long categoryId;

    private Long materialId;

    private String materialCode;

    @NotBlank(message = "Enquiry title is required")
    @Size(max = 180)
    private String title;

    private Map<String, Object> dimensions = new LinkedHashMap<>();

    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity = 1;

    @Size(max = 100)
    private String finishingPreference;

    private Boolean installationRequired = true;

    private Boolean siteMeasurementRequired = false;

    private Long siteAddressId;

    private String siteAddressText;

    @Size(max = 80)
    private String preferredContactTime;

    private String customerNotes;

    private Boolean submitAsDraft = false;

    @Valid
    private List<EnquiryAttachmentRequest> attachments;
}
