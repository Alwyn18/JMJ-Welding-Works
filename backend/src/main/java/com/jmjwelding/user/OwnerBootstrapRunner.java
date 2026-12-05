package com.jmjwelding.user;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Slf4j
@Component
@ConditionalOnProperty(prefix = "app.bootstrap-owner", name = "enabled", havingValue = "true")
@RequiredArgsConstructor
public class OwnerBootstrapRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap-owner.full-name:Aurther Olivera}")
    private String fullName;

    @Value("${app.bootstrap-owner.mobile-number:9999999999}")
    private String mobileNumber;

    @Value("${app.bootstrap-owner.password:Owner@12345}")
    private String password;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByMobileNumber(mobileNumber)) {
            return;
        }
        Role ownerRole = roleRepository.findByName(RoleName.ROLE_OWNER)
                .orElseThrow(() -> new IllegalStateException("ROLE_OWNER not seeded"));

        User owner = User.builder()
                .fullName(fullName)
                .mobileNumber(mobileNumber)
                .passwordHash(passwordEncoder.encode(password))
                .preferredLanguage("en")
                .roles(Set.of(ownerRole))
                .build();
        userRepository.save(owner);
        log.info("Bootstrapped dev owner user with mobile {}", mobileNumber);
    }
}
