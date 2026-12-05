package com.jmjwelding.user.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class UpdateWorkerRequest {

    @Size(min = 2, max = 120)
    private String fullName;

    @Pattern(regexp = "^(en|kn)$", message = "Language must be 'en' or 'kn'")
    private String preferredLanguage;

    @Size(max = 60)
    private String jobRole;

    private String skills;

    private LocalDate joiningDate;

    private Boolean available;

    private Boolean active;
}
