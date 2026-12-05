package com.jmjwelding.enquiry.dto;

import com.jmjwelding.enquiry.EnquiryStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EnquiryStatusUpdateRequest {

    @NotNull(message = "Status is required")
    private EnquiryStatus status;

    private String internalOwnerNotes;
}
