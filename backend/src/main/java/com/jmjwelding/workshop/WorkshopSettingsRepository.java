package com.jmjwelding.workshop;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WorkshopSettingsRepository extends JpaRepository<WorkshopSettings, Long> {
    Optional<WorkshopSettings> findFirstByOrderByIdAsc();
}
