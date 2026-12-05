package com.jmjwelding.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {
    @NotBlank(message = "Mobile number is required")
    private String mobileNumber;

    @NotBlank(message = "Password is required")
    private String password;

    // Optional app/portal enforcement: CUSTOMER | OWNER | WORKER
    private String portal;
}
