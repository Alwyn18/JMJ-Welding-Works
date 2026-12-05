package com.jmjwelding.order.dto;

import com.jmjwelding.order.*;
import com.jmjwelding.workshop.WorkshopSettings;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
public class OrderPaymentResponse {
    private Long id;
    private String receiptNumber;
    private Long orderId;
    private String orderNumber;
    private String orderTitle;
    private Long customerId;
    private String customerName;
    private String customerMobile;
    private BigDecimal amount;
    private BigDecimal orderTotalAmount;
    private BigDecimal orderPaidAmount;
    private BigDecimal orderBalanceAfter;
    private PaymentMode paymentMode;
    private PaymentPlatform paymentPlatform;
    private String paymentPlatformLabel;
    private String transactionReference;
    private PaymentStatus status;
    private String notes;
    private Instant paidAt;
    private Instant verifiedAt;
    private String workshopName;
    private String workshopPhone;
    private String workshopUpiId;

    public static String formatPlatformLabel(PaymentPlatform platform) {
        if (platform == null) return "Cash Counter";
        return switch (platform) {
            case CASH_COUNTER -> "Cash";
            case PHONEPE -> "PhonePe";
            case GOOGLE_PAY -> "Google Pay";
            case PAYTM -> "Paytm";
            case BHIM -> "BHIM UPI";
            case UPI_OTHER -> "UPI App";
        };
    }

    public static OrderPaymentResponse from(OrderPayment p, WorkshopSettings workshop) {
        Order order = p.getOrder();
        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal paid = order.getPaidAmount() != null ? order.getPaidAmount() : BigDecimal.ZERO;
        return OrderPaymentResponse.builder()
                .id(p.getId())
                .receiptNumber(p.getReceiptNumber())
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .orderTitle(order.getEnquiry().getTitle())
                .customerId(p.getCustomer().getId())
                .customerName(p.getCustomer().getFullName())
                .customerMobile(p.getCustomer().getMobileNumber())
                .amount(p.getAmount())
                .orderTotalAmount(total)
                .orderPaidAmount(paid)
                .orderBalanceAfter(p.getBalanceAfter())
                .paymentMode(p.getPaymentMode())
                .paymentPlatform(p.getPaymentPlatform())
                .paymentPlatformLabel(formatPlatformLabel(p.getPaymentPlatform()))
                .transactionReference(p.getTransactionReference())
                .status(p.getStatus())
                .notes(p.getNotes())
                .paidAt(p.getPaidAt())
                .verifiedAt(p.getVerifiedAt())
                .workshopName(workshop != null ? workshop.getWorkshopName() : "J M J Welding Works")
                .workshopPhone(workshop != null ? workshop.getPhoneNumber() : null)
                .workshopUpiId(workshop != null ? workshop.getUpiId() : "jmjweldingworks@oksbi")
                .build();
    }
}
