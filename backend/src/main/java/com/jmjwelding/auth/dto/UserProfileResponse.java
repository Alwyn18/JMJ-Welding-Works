package com.jmjwelding.auth.dto;

import lombok.Builder;
import lombok.Data;

import java.util.Set;

@Data
@Builder
public class UserProfileResponse {
    private Long id;
    private String fullName;
    private String mobileNumber;
    private String email;
    private String preferredLanguage;
    private String profileImageUrl;
    private Set<String> roles;
}
