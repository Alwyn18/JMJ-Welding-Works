package com.jmjwelding.material;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MaterialRepository extends JpaRepository<Material, Long> {
    List<Material> findAllByActiveTrueOrderByIdAsc();
    List<Material> findAllByOrderByIdAsc();
    Optional<Material> findByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCase(String code);
}
