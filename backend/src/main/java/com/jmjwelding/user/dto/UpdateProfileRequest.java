package com.jmjwelding.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @Size(min = 2, max = 120)
    private String fullName;

    @Email(message = "Enter a valid email address")
    @Size(max = 150)
    private String email;

    @Pattern(regexp = "^(en|kn)$", message = "Language must be 'en' or 'kn'")
    private String preferredLanguage;

    private String profileImageUrl;

    @Size(max = 100)
    private String defaultCity;

    @Size(max = 15)
    private String defaultPinCode;

    private String notes;
}
