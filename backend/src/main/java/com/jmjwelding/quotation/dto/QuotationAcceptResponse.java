package com.jmjwelding.quotation.dto;

import com.jmjwelding.order.dto.OrderResponse;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class QuotationAcceptResponse {
    private QuotationResponse quotation;
    private OrderResponse order;
}
