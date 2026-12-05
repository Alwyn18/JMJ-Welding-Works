package com.jmjwelding.catalogue;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {
    List<ProductCategory> findAllByActiveTrueOrderByDisplayOrderAscIdAsc();
    List<ProductCategory> findAllByOrderByDisplayOrderAscIdAsc();
    Optional<ProductCategory> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsByNameIgnoreCase(String name);
}
