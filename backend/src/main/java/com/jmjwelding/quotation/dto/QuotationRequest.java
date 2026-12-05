package com.jmjwelding.quotation.dto;

import com.jmjwelding.quotation.PricingBasis;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class QuotationRequest {

    @NotNull(message = "Enquiry ID is required")
    private Long enquiryId;

    private PricingBasis pricingBasis = PricingBasis.LUMP_SUM;

    @DecimalMin(value = "0.00")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @DecimalMin(value = "0.00")
    private BigDecimal taxAmount = BigDecimal.ZERO;

    private LocalDate validUntil;

    private String termsAndConditions;

    private String changeSummary;

    private Boolean sendImmediately = false;

    @NotEmpty(message = "At least one quotation line item is required")
    @Valid
    private List<QuotationItemRequest> items;
}
