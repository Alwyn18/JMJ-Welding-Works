package com.jmjwelding.order.dto;

import com.jmjwelding.order.OrderStatusHistory;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class OrderStatusHistoryResponse {
    private Long id;
    private String fromStatus;
    private String toStatus;
    private String customerNote;
    private String internalNote;
    private Instant createdAt;

    public static OrderStatusHistoryResponse from(OrderStatusHistory h, boolean includeInternal) {
        return OrderStatusHistoryResponse.builder()
                .id(h.getId())
                .fromStatus(h.getFromStatus())
                .toStatus(h.getToStatus())
                .customerNote(h.getCustomerNote())
                .internalNote(includeInternal ? h.getInternalNote() : null)
                .createdAt(h.getCreatedAt())
                .build();
    }
}
