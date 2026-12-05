package com.jmjwelding.quotation.dto;

import com.jmjwelding.quotation.PricingBasis;
import com.jmjwelding.quotation.Quotation;
import com.jmjwelding.quotation.QuotationStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class QuotationResponse {
    private Long id;
    private String quotationNumber;
    private Long enquiryId;
    private String enquiryNumber;
    private String enquiryTitle;
    private Long customerId;
    private String customerName;
    private String customerMobile;
    private int versionNumber;
    private PricingBasis pricingBasis;
    private BigDecimal subtotalAmount;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;
    private LocalDate validUntil;
    private String termsAndConditions;
    private QuotationStatus status;
    private boolean locked;
    private Instant acceptedAt;
    private List<QuotationItemResponse> items;
    private Instant createdAt;
    private Instant updatedAt;

    public static QuotationResponse from(Quotation q) {
        return QuotationResponse.builder()
                .id(q.getId())
                .quotationNumber(q.getQuotationNumber())
                .enquiryId(q.getEnquiry().getId())
                .enquiryNumber(q.getEnquiry().getEnquiryNumber())
                .enquiryTitle(q.getEnquiry().getTitle())
                .customerId(q.getCustomer().getId())
                .customerName(q.getCustomer().getFullName())
                .customerMobile(q.getCustomer().getMobileNumber())
                .versionNumber(q.getVersionNumber())
                .pricingBasis(q.getPricingBasis())
                .subtotalAmount(q.getSubtotalAmount())
                .discountAmount(q.getDiscountAmount())
                .taxAmount(q.getTaxAmount())
                .totalAmount(q.getTotalAmount())
                .validUntil(q.getValidUntil())
                .termsAndConditions(q.getTermsAndConditions())
                .status(q.getStatus())
                .locked(q.isLocked())
                .acceptedAt(q.getAcceptedAt())
                .items(q.getItems() == null ? List.of() : q.getItems().stream().map(QuotationItemResponse::from).toList())
                .createdAt(q.getCreatedAt())
                .updatedAt(q.getUpdatedAt())
                .build();
    }
}
