package com.jmjwelding.order.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class PaymentLedgerSummaryResponse {
    private BigDecimal totalConfirmedAmount;
    private BigDecimal totalCashAmount;
    private BigDecimal totalOnlineAmount;
    private BigDecimal pendingCashAmount;
    private int pendingCount;
    private int totalCount;
    private List<OrderPaymentResponse> items;
}
