package com.jmjwelding.enquiry.dto;

import com.jmjwelding.enquiry.Enquiry;
import com.jmjwelding.enquiry.EnquiryStatus;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class EnquiryResponse {
    private Long id;
    private String enquiryNumber;
    private Long customerId;
    private String customerName;
    private String customerMobile;
    private Long productId;
    private String productName;
    private Long referenceDesignId;
    private String referenceDesignTitle;
    private Long categoryId;
    private String categoryName;
    private Long materialId;
    private String materialCode;
    private String materialName;
    private String title;
    private Map<String, Object> dimensions;
    private int quantity;
    private String finishingPreference;
    private boolean installationRequired;
    private boolean siteMeasurementRequired;
    private Long siteAddressId;
    private String siteAddressText;
    private String preferredContactTime;
    private String customerNotes;
    private String internalOwnerNotes;
    private EnquiryStatus status;
    private List<EnquiryAttachmentResponse> attachments;
    private Instant createdAt;
    private Instant updatedAt;

    public static EnquiryResponse from(Enquiry e, boolean includeInternalNotes) {
        return EnquiryResponse.builder()
                .id(e.getId())
                .enquiryNumber(e.getEnquiryNumber())
                .customerId(e.getCustomer().getId())
                .customerName(e.getCustomer().getFullName())
                .customerMobile(e.getCustomer().getMobileNumber())
                .productId(e.getProduct() != null ? e.getProduct().getId() : null)
                .productName(e.getProduct() != null ? e.getProduct().getName() : null)
                .referenceDesignId(e.getReferenceDesign() != null ? e.getReferenceDesign().getId() : null)
                .referenceDesignTitle(e.getReferenceDesign() != null ? e.getReferenceDesign().getTitle() : null)
                .categoryId(e.getCategory() != null ? e.getCategory().getId() : null)
                .categoryName(e.getCategory() != null ? e.getCategory().getName() : null)
                .materialId(e.getMaterial() != null ? e.getMaterial().getId() : null)
                .materialCode(e.getMaterial() != null ? e.getMaterial().getCode() : null)
                .materialName(e.getMaterial() != null ? e.getMaterial().getName() : null)
                .title(e.getTitle())
                .dimensions(e.getDimensions() == null ? Map.of() : e.getDimensions())
                .quantity(e.getQuantity())
                .finishingPreference(e.getFinishingPreference())
                .installationRequired(e.isInstallationRequired())
                .siteMeasurementRequired(e.isSiteMeasurementRequired())
                .siteAddressId(e.getSiteAddress() != null ? e.getSiteAddress().getId() : null)
                .siteAddressText(e.getSiteAddressText())
                .preferredContactTime(e.getPreferredContactTime())
                .customerNotes(e.getCustomerNotes())
                .internalOwnerNotes(includeInternalNotes ? e.getInternalOwnerNotes() : null)
                .status(e.getStatus())
                .attachments(e.getAttachments() == null
                        ? List.of()
                        : e.getAttachments().stream().map(EnquiryAttachmentResponse::from).toList())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }
}
