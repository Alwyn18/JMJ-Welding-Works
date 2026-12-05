package com.jmjwelding.order.dto;

import com.jmjwelding.order.PaymentMode;
import com.jmjwelding.order.PaymentPlatform;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class OrderPaymentUpdateRequest {

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Payment amount must be positive")
    private BigDecimal amount;

    private PaymentMode paymentMode;

    private PaymentPlatform paymentPlatform;

    private String transactionReference;

    private String customerNote;

    private String internalNote;
}
