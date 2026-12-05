package com.jmjwelding.quotation.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class QuotationItemRequest {

    @NotBlank(message = "Item type is required")
    @Size(max = 40)
    private String itemType = "MATERIAL";

    @NotBlank(message = "Description is required")
    @Size(max = 255)
    private String description;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.01", message = "Quantity must be greater than 0")
    private BigDecimal quantity = BigDecimal.ONE;

    @Size(max = 30)
    private String unit = "JOB";

    @NotNull(message = "Unit rate is required")
    @DecimalMin(value = "0.00", message = "Unit rate must be 0 or greater")
    private BigDecimal unitRate = BigDecimal.ZERO;

    private Integer displayOrder = 0;
}
