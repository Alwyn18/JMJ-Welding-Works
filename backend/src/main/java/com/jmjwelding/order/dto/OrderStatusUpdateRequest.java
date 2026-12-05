package com.jmjwelding.order.dto;

import com.jmjwelding.order.OrderStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class OrderStatusUpdateRequest {

    @NotNull(message = "Order status is required")
    private OrderStatus status;

    private String customerNote;

    private String internalNote;

    private LocalDate estimatedCompletion;

    private LocalDate actualCompletion;
}
