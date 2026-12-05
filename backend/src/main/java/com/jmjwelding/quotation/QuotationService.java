package com.jmjwelding.quotation;

import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.enquiry.Enquiry;
import com.jmjwelding.enquiry.EnquiryRepository;
import com.jmjwelding.enquiry.EnquiryStatus;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.order.Order;
import com.jmjwelding.order.OrderService;
import com.jmjwelding.order.dto.OrderResponse;
import com.jmjwelding.quotation.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class QuotationService {

    private static final List<QuotationStatus> CUSTOMER_VISIBLE_STATUSES = List.of(
            QuotationStatus.SENT,
            QuotationStatus.MODIFICATION_REQUESTED,
            QuotationStatus.REVISED,
            QuotationStatus.ACCEPTED,
            QuotationStatus.REJECTED,
            QuotationStatus.EXPIRED
    );

    private final QuotationRepository quotationRepository;
    private final QuotationRevisionRepository revisionRepository;
    private final EnquiryRepository enquiryRepository;
    private final OrderService orderService;
    private final NotificationService notificationService;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public PageResponse<QuotationResponse> listQuotations(QuotationStatus status, Pageable pageable) {
        boolean isOwner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        Page<Quotation> page;
        if (isOwner) {
            page = status != null
                    ? quotationRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable)
                    : quotationRepository.findAllByOrderByCreatedAtDesc(pageable);
        } else {
            page = quotationRepository.findAllByCustomerIdAndStatusInOrderByCreatedAtDesc(
                    currentUserId, CUSTOMER_VISIBLE_STATUSES, pageable);
        }
        return PageResponse.from(page, QuotationResponse::from);
    }

    @Transactional(readOnly = true)
    public List<QuotationResponse> listByEnquiry(Long enquiryId) {
        boolean isOwner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(enquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found: " + enquiryId));
        if (!isOwner && !enquiry.getCustomer().getId().equals(currentUserId)) {
            throw new AccessDeniedException("You do not have permission to view quotations for this enquiry");
        }

        return quotationRepository.findAllByEnquiryIdOrderByCreatedAtDesc(enquiryId).stream()
                .filter(q -> isOwner || q.getStatus() != QuotationStatus.DRAFT)
                .map(QuotationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuotationResponse getQuotation(Long id) {
        Quotation quotation = findAuthorizedQuotation(id);
        return QuotationResponse.from(quotation);
    }

    @Transactional(readOnly = true)
    public List<QuotationRevisionResponse> getRevisions(Long id) {
        findAuthorizedQuotation(id);
        return revisionRepository.findAllByQuotationIdOrderByVersionNumberDesc(id)
                .stream().map(QuotationRevisionResponse::from).toList();
    }

    @Transactional
    public QuotationResponse createQuotation(QuotationRequest request) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(request.getEnquiryId())
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found: " + request.getEnquiryId()));
        Long actorId = securityUtil.requireCurrentUserId();

        Quotation quotation = Quotation.builder()
                .quotationNumber(generateQuotationNumber())
                .enquiry(enquiry)
                .customer(enquiry.getCustomer())
                .versionNumber(1)
                .pricingBasis(request.getPricingBasis() != null ? request.getPricingBasis() : PricingBasis.LUMP_SUM)
                .validUntil(request.getValidUntil())
                .termsAndConditions(trimToNull(request.getTermsAndConditions()))
                .status(QuotationStatus.DRAFT)
                .createdBy(actorId)
                .updatedBy(actorId)
                .build();

        applyItemsAndTotals(quotation, request);
        Quotation saved = quotationRepository.save(quotation);

        if (Boolean.TRUE.equals(request.getSendImmediately())) {
            return sendQuotationInternal(saved, request.getChangeSummary(), actorId);
        }
        return QuotationResponse.from(saved);
    }

    @Transactional
    public QuotationResponse updateQuotation(Long id, QuotationRequest request) {
        Quotation existing = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found: " + id));
        if (existing.isLocked() || existing.getStatus() == QuotationStatus.ACCEPTED) {
            throw new BadRequestException("Accepted quotation is locked and cannot be modified");
        }
        Long actorId = securityUtil.requireCurrentUserId();

        boolean wasAlreadySent = existing.getStatus() != QuotationStatus.DRAFT;
        if (wasAlreadySent) {
            existing.setVersionNumber(existing.getVersionNumber() + 1);
            existing.setStatus(QuotationStatus.REVISED);
        }

        if (request.getPricingBasis() != null) {
            existing.setPricingBasis(request.getPricingBasis());
        }
        existing.setValidUntil(request.getValidUntil());
        existing.setTermsAndConditions(trimToNull(request.getTermsAndConditions()));
        existing.setUpdatedBy(actorId);

        existing.getItems().clear();
        applyItemsAndTotals(existing, request);
        Quotation saved = quotationRepository.save(existing);

        if (Boolean.TRUE.equals(request.getSendImmediately())) {
            return sendQuotationInternal(saved, request.getChangeSummary(), actorId);
        }
        return QuotationResponse.from(saved);
    }

    @Transactional
    public QuotationResponse sendQuotation(Long id, String changeSummary) {
        Quotation quotation = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found: " + id));
        if (quotation.isLocked() || quotation.getStatus() == QuotationStatus.ACCEPTED) {
            throw new BadRequestException("Accepted quotation is already locked");
        }
        return sendQuotationInternal(quotation, changeSummary, securityUtil.requireCurrentUserId());
    }

    @Transactional
    public QuotationAcceptResponse acceptQuotation(Long id) {
        Quotation quotation = findAuthorizedQuotation(id);
        Long actorId = securityUtil.requireCurrentUserId();

        if (!securityUtil.isOwner() && !quotation.getCustomer().getId().equals(actorId)) {
            throw new AccessDeniedException("Only the customer can accept this quotation");
        }
        if (quotation.isLocked() || quotation.getStatus() == QuotationStatus.ACCEPTED) {
            throw new BadRequestException("Quotation has already been accepted");
        }
        if (quotation.getStatus() != QuotationStatus.SENT && quotation.getStatus() != QuotationStatus.REVISED) {
            throw new BadRequestException("Only SENT or REVISED quotations can be accepted");
        }

        quotation.setStatus(QuotationStatus.ACCEPTED);
        quotation.setLocked(true);
        quotation.setAcceptedAt(Instant.now());
        quotation.setUpdatedBy(actorId);
        Quotation saved = quotationRepository.save(quotation);

        ensureRevisionSnapshot(saved, "Quotation accepted by customer", actorId);

        Enquiry enquiry = saved.getEnquiry();
        enquiry.setStatus(EnquiryStatus.APPROVED);
        enquiryRepository.save(enquiry);

        Order order = orderService.createOrderFromAcceptedQuotation(saved, actorId);

        notificationService.notifyOwners(
                "Quotation " + saved.getQuotationNumber() + " Accepted",
                saved.getCustomer().getFullName() + " accepted quotation. Order " + order.getOrderNumber() + " created.",
                "ORDER",
                order.getId()
        );

        return QuotationAcceptResponse.builder()
                .quotation(QuotationResponse.from(saved))
                .order(OrderResponse.from(order, securityUtil.isOwner()))
                .build();
    }

    @Transactional
    public QuotationResponse requestModification(Long id, QuotationCustomerActionRequest request) {
        Quotation quotation = findAuthorizedQuotation(id);
        if (quotation.isLocked() || quotation.getStatus() == QuotationStatus.ACCEPTED) {
            throw new BadRequestException("Accepted quotation is locked");
        }
        if (quotation.getStatus() != QuotationStatus.SENT && quotation.getStatus() != QuotationStatus.REVISED) {
            throw new BadRequestException("Modification can only be requested on a sent quotation");
        }

        quotation.setStatus(QuotationStatus.MODIFICATION_REQUESTED);
        quotation.setUpdatedBy(securityUtil.requireCurrentUserId());
        Quotation saved = quotationRepository.save(quotation);

        String reasonText = (request != null && request.getReason() != null && !request.getReason().isBlank())
                ? request.getReason().trim()
                : "Customer requested a quotation revision.";
        notificationService.notifyOwners(
                "Modification Requested: " + saved.getQuotationNumber(),
                saved.getCustomer().getFullName() + ": " + reasonText,
                "QUOTATION",
                saved.getId()
        );
        return QuotationResponse.from(saved);
    }

    @Transactional
    public QuotationResponse rejectQuotation(Long id, QuotationCustomerActionRequest request) {
        Quotation quotation = findAuthorizedQuotation(id);
        if (quotation.isLocked() || quotation.getStatus() == QuotationStatus.ACCEPTED) {
            throw new BadRequestException("Accepted quotation is locked");
        }
        quotation.setStatus(QuotationStatus.REJECTED);
        quotation.setUpdatedBy(securityUtil.requireCurrentUserId());
        Quotation saved = quotationRepository.save(quotation);

        Enquiry enquiry = saved.getEnquiry();
        enquiry.setStatus(EnquiryStatus.REJECTED);
        enquiryRepository.save(enquiry);

        String reasonText = (request != null && request.getReason() != null && !request.getReason().isBlank())
                ? request.getReason().trim()
                : "Customer declined the quotation.";
        notificationService.notifyOwners(
                "Quotation Rejected: " + saved.getQuotationNumber(),
                saved.getCustomer().getFullName() + ": " + reasonText,
                "QUOTATION",
                saved.getId()
        );
        return QuotationResponse.from(saved);
    }

    private QuotationResponse sendQuotationInternal(Quotation quotation, String changeSummary, Long actorId) {
        quotation.setStatus(QuotationStatus.SENT);
        quotation.setUpdatedBy(actorId);
        Quotation saved = quotationRepository.save(quotation);

        ensureRevisionSnapshot(saved,
                changeSummary != null && !changeSummary.isBlank()
                        ? changeSummary.trim()
                        : "Quotation v" + saved.getVersionNumber() + " sent to customer",
                actorId);

        Enquiry enquiry = saved.getEnquiry();
        enquiry.setStatus(EnquiryStatus.QUOTATION_SENT);
        enquiryRepository.save(enquiry);

        notificationService.notifyUser(
                saved.getCustomer(),
                "Quotation " + saved.getQuotationNumber() + " Received",
                "Total: Rs. " + saved.getTotalAmount() + " for " + enquiry.getTitle(),
                "QUOTATION",
                saved.getId()
        );
        return QuotationResponse.from(saved);
    }

    private void ensureRevisionSnapshot(Quotation quotation, String summary, Long actorId) {
        if (revisionRepository.existsByQuotationIdAndVersionNumber(quotation.getId(), quotation.getVersionNumber())) {
            return;
        }
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("quotationNumber", quotation.getQuotationNumber());
        snapshot.put("versionNumber", quotation.getVersionNumber());
        snapshot.put("pricingBasis", quotation.getPricingBasis().name());
        snapshot.put("subtotalAmount", quotation.getSubtotalAmount());
        snapshot.put("discountAmount", quotation.getDiscountAmount());
        snapshot.put("taxAmount", quotation.getTaxAmount());
        snapshot.put("totalAmount", quotation.getTotalAmount());
        snapshot.put("validUntil", quotation.getValidUntil() != null ? quotation.getValidUntil().toString() : null);
        snapshot.put("termsAndConditions", quotation.getTermsAndConditions());
        snapshot.put("items", quotation.getItems().stream().map(item -> {
            Map<String, Object> itemMap = new LinkedHashMap<>();
            itemMap.put("itemType", item.getItemType());
            itemMap.put("description", item.getDescription());
            itemMap.put("quantity", item.getQuantity());
            itemMap.put("unit", item.getUnit());
            itemMap.put("unitRate", item.getUnitRate());
            itemMap.put("lineTotal", item.getLineTotal());
            return itemMap;
        }).toList());

        revisionRepository.save(QuotationRevision.builder()
                .quotation(quotation)
                .versionNumber(quotation.getVersionNumber())
                .snapshotPayload(snapshot)
                .changeSummary(summary)
                .createdBy(actorId)
                .build());
    }

    private void applyItemsAndTotals(Quotation quotation, QuotationRequest request) {
        BigDecimal subtotal = BigDecimal.ZERO;
        int orderIdx = 0;
        for (QuotationItemRequest itemReq : request.getItems()) {
            BigDecimal qty = itemReq.getQuantity().setScale(2, RoundingMode.HALF_UP);
            BigDecimal rate = itemReq.getUnitRate().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineTotal);

            QuotationItem item = QuotationItem.builder()
                    .quotation(quotation)
                    .itemType(itemReq.getItemType().trim().toUpperCase(Locale.ROOT))
                    .description(itemReq.getDescription().trim())
                    .quantity(qty)
                    .unit(itemReq.getUnit() != null && !itemReq.getUnit().isBlank()
                            ? itemReq.getUnit().trim().toUpperCase(Locale.ROOT)
                            : "JOB")
                    .unitRate(rate)
                    .lineTotal(lineTotal)
                    .displayOrder(itemReq.getDisplayOrder() != null ? itemReq.getDisplayOrder() : orderIdx)
                    .build();
            quotation.getItems().add(item);
            orderIdx++;
        }

        BigDecimal discount = request.getDiscountAmount() != null
                ? request.getDiscountAmount().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        BigDecimal tax = request.getTaxAmount() != null
                ? request.getTaxAmount().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        BigDecimal total = subtotal.subtract(discount).add(tax).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

        quotation.setSubtotalAmount(subtotal.setScale(2, RoundingMode.HALF_UP));
        quotation.setDiscountAmount(discount);
        quotation.setTaxAmount(tax);
        quotation.setTotalAmount(total);
    }

    private Quotation findAuthorizedQuotation(Long id) {
        Quotation quotation = quotationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found: " + id));
        boolean isOwner = securityUtil.isOwner();
        if (!isOwner) {
            if (!quotation.getCustomer().getId().equals(securityUtil.requireCurrentUserId())
                    || quotation.getStatus() == QuotationStatus.DRAFT) {
                throw new AccessDeniedException("You do not have permission to access this quotation");
            }
        }
        return quotation;
    }

    private String generateQuotationNumber() {
        int year = Year.now().getValue();
        long seq = quotationRepository.count() + 1;
        String candidate = String.format("JMJ-QT-%d-%04d", year, seq);
        while (quotationRepository.existsByQuotationNumber(candidate)) {
            seq++;
            candidate = String.format("JMJ-QT-%d-%04d", year, seq);
        }
        return candidate;
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
