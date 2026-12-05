package com.jmjwelding.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMobileNumberAndDeletedAtIsNull(String mobileNumber);
    Optional<User> findByIdAndDeletedAtIsNull(Long id);
    boolean existsByMobileNumber(String mobileNumber);
    boolean existsByEmail(String email);

    @Query("SELECT DISTINCT u FROM User u JOIN u.roles r WHERE r.name = :roleName AND u.deletedAt IS NULL AND u.active = true ORDER BY u.id ASC")
    List<User> findActiveByRole(@Param("roleName") RoleName roleName);
}
