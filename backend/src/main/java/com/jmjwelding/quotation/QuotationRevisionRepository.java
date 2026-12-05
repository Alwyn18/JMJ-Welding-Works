package com.jmjwelding.quotation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuotationRevisionRepository extends JpaRepository<QuotationRevision, Long> {
    List<QuotationRevision> findAllByQuotationIdOrderByVersionNumberDesc(Long quotationId);
    boolean existsByQuotationIdAndVersionNumber(Long quotationId, int versionNumber);
}
