package com.jmjwelding.quotation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    Page<Quotation> findAllByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    Page<Quotation> findAllByCustomerIdAndStatusInOrderByCreatedAtDesc(Long customerId, List<QuotationStatus> statuses, Pageable pageable);
    Page<Quotation> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Quotation> findAllByStatusOrderByCreatedAtDesc(QuotationStatus status, Pageable pageable);
    List<Quotation> findAllByEnquiryIdOrderByCreatedAtDesc(Long enquiryId);
    Optional<Quotation> findByEnquiryId(Long enquiryId);
    boolean existsByQuotationNumber(String quotationNumber);
    long countByStatusIn(List<QuotationStatus> statuses);
}
