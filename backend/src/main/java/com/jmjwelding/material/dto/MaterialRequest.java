package com.jmjwelding.material.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class MaterialRequest {

    @NotBlank(message = "Material code is required")
    @Size(max = 30, message = "Material code must be at most 30 characters")
    private String code;

    @NotBlank(message = "Material name is required")
    @Size(max = 100, message = "Material name must be at most 100 characters")
    private String name;

    @Size(max = 60, message = "Grade must be at most 60 characters")
    private String grade;

    private String description;

    private String typicalApplications;

    private String corrosionNotes;

    private List<String> finishingOptions = new ArrayList<>();

    private Boolean active = true;
}
