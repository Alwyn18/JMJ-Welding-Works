package com.jmjwelding.quotation.dto;

import com.jmjwelding.quotation.QuotationItem;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class QuotationItemResponse {
    private Long id;
    private String itemType;
    private String description;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal unitRate;
    private BigDecimal lineTotal;
    private int displayOrder;

    public static QuotationItemResponse from(QuotationItem item) {
        return QuotationItemResponse.builder()
                .id(item.getId())
                .itemType(item.getItemType())
                .description(item.getDescription())
                .quantity(item.getQuantity())
                .unit(item.getUnit())
                .unitRate(item.getUnitRate())
                .lineTotal(item.getLineTotal())
                .displayOrder(item.getDisplayOrder())
                .build();
    }
}
