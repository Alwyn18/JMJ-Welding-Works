package com.jmjwelding.design;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface DesignRepository extends JpaRepository<Design, Long>, JpaSpecificationExecutor<Design> {
    Optional<Design> findByIdAndDeletedAtIsNull(Long id);
}
