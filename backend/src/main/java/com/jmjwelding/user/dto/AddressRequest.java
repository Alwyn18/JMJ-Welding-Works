package com.jmjwelding.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class AddressRequest {

    @Size(max = 50)
    private String label = "Home";

    @NotBlank(message = "Address line 1 is required")
    @Size(max = 200)
    private String addressLine1;

    @Size(max = 200)
    private String addressLine2;

    @Size(max = 150)
    private String landmark;

    @Size(max = 100)
    private String city = "Sira";

    @Size(max = 100)
    private String district = "Tumkur";

    @Size(max = 100)
    private String state = "Karnataka";

    @Size(max = 15)
    private String pinCode;

    private BigDecimal latitude;

    private BigDecimal longitude;

    private Boolean defaultAddress = false;
}
