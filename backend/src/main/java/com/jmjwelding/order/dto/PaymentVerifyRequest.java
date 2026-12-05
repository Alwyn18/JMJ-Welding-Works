package com.jmjwelding.order.dto;

import lombok.Data;

@Data
public class PaymentVerifyRequest {
    private boolean approved;
    private String note;
}
