package com.jmjwelding.enquiry;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EnquiryAttachmentRepository extends JpaRepository<EnquiryAttachment, Long> {
    Optional<EnquiryAttachment> findByIdAndEnquiryId(Long id, Long enquiryId);
}
