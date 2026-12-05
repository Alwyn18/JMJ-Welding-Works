package com.jmjwelding.quotation;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.quotation.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quotations")
@PreAuthorize("hasAnyRole('OWNER','CUSTOMER')")
@RequiredArgsConstructor
public class QuotationController {

    private final QuotationService quotationService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<QuotationResponse>>> list(
            @RequestParam(required = false) QuotationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int clamped = Math.min(Math.max(size, 1), 100);
        return ResponseEntity.ok(ApiResponse.ok(
                quotationService.listQuotations(status, PageRequest.of(Math.max(page, 0), clamped))));
    }

    @GetMapping("/enquiry/{enquiryId}")
    public ResponseEntity<ApiResponse<List<QuotationResponse>>> listByEnquiry(@PathVariable Long enquiryId) {
        return ResponseEntity.ok(ApiResponse.ok(quotationService.listByEnquiry(enquiryId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<QuotationResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(quotationService.getQuotation(id)));
    }

    @GetMapping("/{id}/revisions")
    public ResponseEntity<ApiResponse<List<QuotationRevisionResponse>>> revisions(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(quotationService.getRevisions(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<QuotationResponse>> create(@Valid @RequestBody QuotationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Quotation created", quotationService.createQuotation(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<QuotationResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody QuotationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Quotation updated", quotationService.updateQuotation(id, request)));
    }

    @PostMapping("/{id}/send")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<QuotationResponse>> send(
            @PathVariable Long id,
            @RequestParam(required = false) String changeSummary) {
        return ResponseEntity.ok(ApiResponse.ok("Quotation sent", quotationService.sendQuotation(id, changeSummary)));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<QuotationAcceptResponse>> accept(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Quotation accepted and order created",
                quotationService.acceptQuotation(id)));
    }

    @PostMapping("/{id}/request-modification")
    public ResponseEntity<ApiResponse<QuotationResponse>> requestModification(
            @PathVariable Long id,
            @RequestBody(required = false) QuotationCustomerActionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Modification requested",
                quotationService.requestModification(id, request)));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<QuotationResponse>> reject(
            @PathVariable Long id,
            @RequestBody(required = false) QuotationCustomerActionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Quotation rejected",
                quotationService.rejectQuotation(id, request)));
    }
}
