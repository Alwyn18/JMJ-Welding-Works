package com.jmjwelding.auth.service;

import com.jmjwelding.auth.dto.*;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.security.CustomUserDetailsService;
import com.jmjwelding.security.JwtService;
import com.jmjwelding.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse registerCustomer(RegisterRequest request) {
        if (userRepository.existsByMobileNumber(request.getMobileNumber())) {
            throw new BadRequestException("Mobile number is already registered");
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()
                && userRepository.existsByEmail(request.getEmail().trim())) {
            throw new BadRequestException("Email address is already registered");
        }

        Role customerRole = roleRepository.findByName(RoleName.ROLE_CUSTOMER)
                .orElseThrow(() -> new ResourceNotFoundException("Default customer role not seeded"));

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .mobileNumber(request.getMobileNumber().trim())
                .email(request.getEmail() != null && !request.getEmail().isBlank() ? request.getEmail().trim() : null)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .preferredLanguage(request.getPreferredLanguage() != null ? request.getPreferredLanguage() : "en")
                .roles(Set.of(customerRole))
                .build();

        userRepository.save(user);
        return buildAuthResponse(user);
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getMobileNumber().trim(), request.getPassword()));

        User user = userRepository.findByMobileNumberAndDeletedAtIsNull(request.getMobileNumber().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        enforcePortalAccess(user, request.getPortal());
        return buildAuthResponse(user);
    }

    private void enforcePortalAccess(User user, String portal) {
        if (portal == null || portal.isBlank()) {
            return;
        }
        String normalized = portal.trim().toUpperCase();
        Set<RoleName> roleNames = user.getRoles().stream().map(Role::getName).collect(Collectors.toSet());
        switch (normalized) {
            case "CUSTOMER" -> {
                if (!roleNames.contains(RoleName.ROLE_CUSTOMER)) {
                    throw new AccessDeniedException("Owner and worker accounts must sign in using the JMJ Workshop Staff app");
                }
            }
            case "OWNER" -> {
                if (!roleNames.contains(RoleName.ROLE_OWNER)) {
                    throw new AccessDeniedException("Access denied: Only the workshop owner can sign in to the Owner portal");
                }
            }
            case "WORKER" -> {
                if (!roleNames.contains(RoleName.ROLE_WORKER)) {
                    throw new AccessDeniedException("Please use a registered worker batch account for the Worker portal");
                }
            }
            default -> throw new BadRequestException("Unsupported portal value: " + portal);
        }
    }

    public AuthResponse refresh(RefreshTokenRequest request) {
        String mobileNumber = jwtService.extractMobileNumber(request.getRefreshToken());
        UserDetails userDetails = userDetailsService.loadUserByUsername(mobileNumber);

        if (!jwtService.isTokenValid(request.getRefreshToken(), userDetails, "REFRESH")) {
            throw new BadRequestException("Invalid or expired refresh token");
        }

        User user = userRepository.findByMobileNumberAndDeletedAtIsNull(mobileNumber)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return buildAuthResponse(user);
    }

    public UserProfileResponse getProfile(String mobileNumber) {
        User user = userRepository.findByMobileNumberAndDeletedAtIsNull(mobileNumber)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toProfile(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getMobileNumber());
        return AuthResponse.builder()
                .accessToken(jwtService.generateAccessToken(userDetails))
                .refreshToken(jwtService.generateRefreshToken(userDetails))
                .user(toProfile(user))
                .build();
    }

    private UserProfileResponse toProfile(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .mobileNumber(user.getMobileNumber())
                .email(user.getEmail())
                .preferredLanguage(user.getPreferredLanguage())
                .profileImageUrl(user.getProfileImageUrl())
                .roles(user.getRoles().stream().map(r -> r.getName().name()).collect(Collectors.toSet()))
                .build();
    }
}
