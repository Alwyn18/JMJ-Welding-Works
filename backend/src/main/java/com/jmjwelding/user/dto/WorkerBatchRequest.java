package com.jmjwelding.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class WorkerBatchRequest {

    @NotBlank(message = "Batch code is required")
    @Size(max = 30)
    private String batchCode;

    @NotBlank(message = "Batch name is required")
    @Size(max = 100)
    private String name;

    @Size(max = 140)
    private String speciality;

    private Long leadWorkerId;

    private Boolean active;

    private List<Long> workerIds;
}
