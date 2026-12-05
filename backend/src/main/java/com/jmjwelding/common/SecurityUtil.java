package com.jmjwelding.common;

import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.user.User;
import com.jmjwelding.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class SecurityUtil {

    private final UserRepository userRepository;

    public boolean hasRole(String roleName) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> roleName.equals(a.getAuthority()));
    }

    public boolean isOwner() {
        return hasRole("ROLE_OWNER");
    }

    public boolean isWorker() {
        return hasRole("ROLE_WORKER");
    }

    public boolean isCustomer() {
        return hasRole("ROLE_CUSTOMER");
    }

    public Optional<User> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return Optional.empty();
        }
        return userRepository.findByMobileNumberAndDeletedAtIsNull(auth.getName());
    }

    public User requireCurrentUser() {
        return getCurrentUser()
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    public Optional<Long> getCurrentUserId() {
        return getCurrentUser().map(User::getId);
    }

    public Long requireCurrentUserId() {
        return requireCurrentUser().getId();
    }
}
