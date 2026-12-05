package com.jmjwelding.order.dto;

import com.jmjwelding.order.Order;
import com.jmjwelding.order.OrderStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@Data
@Builder
public class OrderResponse {
    private Long id;
    private String orderNumber;
    private Long quotationId;
    private String quotationNumber;
    private Long enquiryId;
    private String enquiryNumber;
    private String title;
    private Long customerId;
    private String customerName;
    private String customerMobile;
    private Map<String, Object> approvedSpecifications;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal balanceAmount;
    private OrderStatus status;
    private LocalDate estimatedCompletion;
    private LocalDate actualCompletion;
    private String internalOwnerNotes;
    private Instant createdAt;
    private Instant updatedAt;

    public static OrderResponse from(Order o, boolean includeInternal) {
        return from(o, includeInternal, true);
    }

    public static OrderResponse from(Order o, boolean includeInternal, boolean includeFinancials) {
        BigDecimal total = o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal paid = o.getPaidAmount() != null ? o.getPaidAmount() : BigDecimal.ZERO;
        Map<String, Object> specs = o.getApprovedSpecifications() == null
                ? Map.of()
                : new LinkedHashMap<>(o.getApprovedSpecifications());
        if (!includeFinancials) {
            specs.remove("pricingBasis");
            specs.remove("quotationVersion");
        }
        return OrderResponse.builder()
                .id(o.getId())
                .orderNumber(o.getOrderNumber())
                .quotationId(includeFinancials ? o.getQuotation().getId() : null)
                .quotationNumber(includeFinancials ? o.getQuotation().getQuotationNumber() : null)
                .enquiryId(o.getEnquiry().getId())
                .enquiryNumber(o.getEnquiry().getEnquiryNumber())
                .title(o.getEnquiry().getTitle())
                .customerId(o.getCustomer().getId())
                .customerName(o.getCustomer().getFullName())
                .customerMobile(o.getCustomer().getMobileNumber())
                .approvedSpecifications(specs)
                .totalAmount(includeFinancials ? total : null)
                .paidAmount(includeFinancials ? paid : null)
                .balanceAmount(includeFinancials ? total.subtract(paid).max(BigDecimal.ZERO) : null)
                .status(o.getStatus())
                .estimatedCompletion(o.getEstimatedCompletion())
                .actualCompletion(o.getActualCompletion())
                .internalOwnerNotes(includeInternal ? o.getInternalOwnerNotes() : null)
                .createdAt(o.getCreatedAt())
                .updatedAt(o.getUpdatedAt())
                .build();
    }
}
