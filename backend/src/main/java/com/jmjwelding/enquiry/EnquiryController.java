package com.jmjwelding.enquiry;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.enquiry.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/enquiries")
@PreAuthorize("hasAnyRole('OWNER','CUSTOMER')")
@RequiredArgsConstructor
public class EnquiryController {

    private final EnquiryService enquiryService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<EnquiryResponse>>> list(
            @RequestParam(required = false) EnquiryStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int clamped = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), clamped, Sort.by(Sort.Order.desc("createdAt")));
        return ResponseEntity.ok(ApiResponse.ok(enquiryService.listEnquiries(status, search, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<EnquiryResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(enquiryService.getEnquiry(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<EnquiryResponse>> create(@Valid @RequestBody EnquiryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Enquiry submitted", enquiryService.createEnquiry(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<EnquiryResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Enquiry updated", enquiryService.updateEnquiry(id, request)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<EnquiryResponse>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryStatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Enquiry status updated",
                enquiryService.updateEnquiryStatus(id, request)));
    }

    @PostMapping("/{id}/attachments")
    public ResponseEntity<ApiResponse<EnquiryAttachmentResponse>> addAttachment(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryAttachmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Attachment added", enquiryService.addAttachment(id, request)));
    }

    @PostMapping(value = "/{id}/attachments/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<EnquiryAttachmentResponse>> uploadAttachment(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "IMAGE") String fileType) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Attachment uploaded",
                        enquiryService.uploadAndAddAttachment(id, file, fileType)));
    }

    @DeleteMapping("/{id}/attachments/{attachmentId}")
    public ResponseEntity<ApiResponse<Void>> deleteAttachment(
            @PathVariable Long id,
            @PathVariable Long attachmentId) {
        enquiryService.deleteAttachment(id, attachmentId);
        return ResponseEntity.ok(ApiResponse.ok("Attachment deleted", null));
    }
}
