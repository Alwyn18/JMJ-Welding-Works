package com.jmjwelding.catalogue;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    Optional<Product> findByIdAndDeletedAtIsNull(Long id);
    Optional<Product> findBySlugAndDeletedAtIsNull(String slug);
    boolean existsBySlug(String slug);
    long countByDeletedAtIsNull();
}
