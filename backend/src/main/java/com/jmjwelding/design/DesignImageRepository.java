package com.jmjwelding.design;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DesignImageRepository extends JpaRepository<DesignImage, Long> {
    Optional<DesignImage> findByIdAndDesignId(Long id, Long designId);
}
