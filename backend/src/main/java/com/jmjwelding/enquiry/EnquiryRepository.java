package com.jmjwelding.enquiry;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long>, JpaSpecificationExecutor<Enquiry> {
    Optional<Enquiry> findByIdAndDeletedAtIsNull(Long id);
    boolean existsByEnquiryNumber(String enquiryNumber);
    long countByDeletedAtIsNull();
    long countByDeletedAtIsNullAndStatusIn(java.util.List<EnquiryStatus> statuses);
}
