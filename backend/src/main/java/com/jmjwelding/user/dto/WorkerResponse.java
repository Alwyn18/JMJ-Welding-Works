package com.jmjwelding.user.dto;

import com.jmjwelding.user.User;
import com.jmjwelding.user.WorkerProfile;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class WorkerResponse {
    private Long id;
    private Long workerProfileId;
    private String fullName;
    private String mobileNumber;
    private String email;
    private String preferredLanguage;
    private String jobRole;
    private String skills;
    private LocalDate joiningDate;
    private boolean available;
    private boolean active;

    public static WorkerResponse from(WorkerProfile profile) {
        User u = profile.getUser();
        return WorkerResponse.builder()
                .id(u.getId())
                .workerProfileId(profile.getId())
                .fullName(u.getFullName())
                .mobileNumber(u.getMobileNumber())
                .email(u.getEmail())
                .preferredLanguage(u.getPreferredLanguage())
                .jobRole(profile.getJobRole())
                .skills(profile.getSkills())
                .joiningDate(profile.getJoiningDate())
                .available(profile.isAvailable())
                .active(u.isActive())
                .build();
    }
}
