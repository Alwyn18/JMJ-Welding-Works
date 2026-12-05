package com.jmjwelding.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateWorkerRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 120)
    private String fullName;

    @NotBlank(message = "Mobile number is required")
    @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
    private String mobileNumber;

    @Email(message = "Enter a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 64)
    private String password;

    @Pattern(regexp = "^(en|kn)$", message = "Language must be 'en' or 'kn'")
    private String preferredLanguage = "kn";

    @NotBlank(message = "Job role is required")
    @Size(max = 60)
    private String jobRole;

    private String skills;

    private LocalDate joiningDate;

    private Boolean available = true;
}
