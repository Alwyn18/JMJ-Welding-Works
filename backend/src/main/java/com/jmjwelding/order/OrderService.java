package com.jmjwelding.order;

import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.enquiry.Enquiry;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.order.dto.*;
import com.jmjwelding.quotation.Quotation;
import com.jmjwelding.task.ProjectTaskRepository;
import com.jmjwelding.user.WorkerBatchMemberRepository;
import com.jmjwelding.workshop.WorkshopSettings;
import com.jmjwelding.workshop.WorkshopSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final OrderPaymentRepository paymentRepository;
    private final ProjectTaskRepository taskRepository;
    private final WorkerBatchMemberRepository batchMemberRepository;
    private final WorkshopSettingsRepository workshopSettingsRepository;
    private final NotificationService notificationService;
    private final SecurityUtil securityUtil;

    @Transactional
    public Order createOrderFromAcceptedQuotation(Quotation quotation, Long actorUserId) {
        return orderRepository.findByQuotationId(quotation.getId()).orElseGet(() -> {
            Enquiry enquiry = quotation.getEnquiry();
            Map<String, Object> specs = new LinkedHashMap<>();
            specs.put("title", enquiry.getTitle());
            specs.put("quantity", enquiry.getQuantity());
            specs.put("dimensions", enquiry.getDimensions() != null ? enquiry.getDimensions() : Map.of());
            specs.put("finishingPreference", enquiry.getFinishingPreference());
            specs.put("installationRequired", enquiry.isInstallationRequired());
            specs.put("siteAddressText", enquiry.getSiteAddressText());
            specs.put("quotationVersion", quotation.getVersionNumber());
            specs.put("pricingBasis", quotation.getPricingBasis().name());
            if (enquiry.getCategory() != null) {
                specs.put("categoryName", enquiry.getCategory().getName());
            }
            if (enquiry.getMaterial() != null) {
                specs.put("materialCode", enquiry.getMaterial().getCode());
                specs.put("materialName", enquiry.getMaterial().getName());
            }

            Order order = Order.builder()
                    .orderNumber(generateOrderNumber())
                    .quotation(quotation)
                    .enquiry(enquiry)
                    .customer(quotation.getCustomer())
                    .approvedSpecifications(specs)
                    .totalAmount(quotation.getTotalAmount())
                    .paidAmount(BigDecimal.ZERO)
                    .status(OrderStatus.QUOTATION_ACCEPTED)
                    .createdBy(actorUserId)
                    .updatedBy(actorUserId)
                    .build();
            Order saved = orderRepository.save(order);

            historyRepository.save(OrderStatusHistory.builder()
                    .order(saved)
                    .fromStatus(null)
                    .toStatus(OrderStatus.QUOTATION_ACCEPTED.name())
                    .customerNote("Quotation " + quotation.getQuotationNumber() + " accepted and order created.")
                    .changedBy(actorUserId)
                    .build());

            return saved;
        });
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listOrders(OrderStatus status, Pageable pageable) {
        boolean isOwner = securityUtil.isOwner();
        boolean isWorkerOnly = !isOwner && securityUtil.isWorker();
        Long currentUserId = securityUtil.requireCurrentUserId();

        Page<Order> page;
        if (isOwner) {
            page = status != null
                    ? orderRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable)
                    : orderRepository.findAllByOrderByCreatedAtDesc(pageable);
        } else if (isWorkerOnly) {
            List<Long> batchIds = getWorkerBatchIds(currentUserId);
            List<Long> assignedOrderIds = taskRepository.findDistinctOrderIdsAssignedToWorkerOrBatches(
                    currentUserId, !batchIds.isEmpty(), batchIds);
            if (assignedOrderIds.isEmpty()) {
                return PageResponse.from(Page.<Order>empty(pageable), o -> OrderResponse.from(o, false, false));
            }
            page = status != null
                    ? orderRepository.findAllByIdInAndStatusOrderByCreatedAtDesc(assignedOrderIds, status, pageable)
                    : orderRepository.findAllByIdInOrderByCreatedAtDesc(assignedOrderIds, pageable);
            return PageResponse.from(page, o -> OrderResponse.from(o, false, false));
        } else {
            page = orderRepository.findAllByCustomerIdOrderByCreatedAtDesc(currentUserId, pageable);
        }
        return PageResponse.from(page, o -> OrderResponse.from(o, isOwner, true));
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long id) {
        Order order = findAuthorizedOrder(id);
        boolean isOwner = securityUtil.isOwner();
        boolean isWorkerOnly = !isOwner && securityUtil.isWorker();
        return OrderResponse.from(order, isOwner, !isWorkerOnly);
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistoryResponse> getOrderHistory(Long id) {
        findAuthorizedOrder(id);
        boolean isOwner = securityUtil.isOwner();
        return historyRepository.findAllByOrderIdOrderByCreatedAtAscIdAsc(id)
                .stream()
                .map(h -> OrderStatusHistoryResponse.from(h, isOwner))
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        Long actorId = securityUtil.requireCurrentUserId();

        OrderStatus previous = order.getStatus();
        order.setStatus(request.getStatus());
        if (request.getEstimatedCompletion() != null) {
            order.setEstimatedCompletion(request.getEstimatedCompletion());
        }
        if (request.getActualCompletion() != null) {
            order.setActualCompletion(request.getActualCompletion());
        } else if (request.getStatus() == OrderStatus.COMPLETED && order.getActualCompletion() == null) {
            order.setActualCompletion(LocalDate.now());
        }
        if (request.getInternalNote() != null && !request.getInternalNote().isBlank()) {
            order.setInternalOwnerNotes(request.getInternalNote().trim());
        }
        order.setUpdatedBy(actorId);

        Order saved = orderRepository.save(order);
        historyRepository.save(OrderStatusHistory.builder()
                .order(saved)
                .fromStatus(previous.name())
                .toStatus(request.getStatus().name())
                .customerNote(trimToNull(request.getCustomerNote()))
                .internalNote(trimToNull(request.getInternalNote()))
                .changedBy(actorId)
                .build());

        notificationService.notifyUser(
                saved.getCustomer(),
                "Order " + saved.getOrderNumber() + " Updated",
                "Status changed to " + saved.getStatus().name().replace('_', ' '),
                "ORDER",
                saved.getId()
        );

        return OrderResponse.from(saved, true);
    }

    @Transactional
    public OrderPaymentResponse recordPayment(Long id, OrderPaymentUpdateRequest request) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        Long actorId = securityUtil.requireCurrentUserId();
        boolean isOwner = securityUtil.isOwner();
        boolean isWorkerOnly = !isOwner && securityUtil.isWorker();

        if (isWorkerOnly) {
            throw new AccessDeniedException("Workshop staff cannot record or view order payments");
        }
        if (!isOwner && !order.getCustomer().getId().equals(actorId)) {
            throw new AccessDeniedException("You do not have permission to pay for this order");
        }

        BigDecimal amount = request.getAmount();
        BigDecimal currentPaid = order.getPaidAmount() != null ? order.getPaidAmount() : BigDecimal.ZERO;
        BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal remainingDue = totalAmount.subtract(currentPaid).max(BigDecimal.ZERO);

        if (amount.compareTo(remainingDue) > 0) {
            throw new BadRequestException("Payment exceeds remaining balance due (Rs. " + remainingDue + ")");
        }

        PaymentMode mode = request.getPaymentMode() != null ? request.getPaymentMode() : PaymentMode.CASH;
        PaymentPlatform platform = request.getPaymentPlatform();
        if (mode == PaymentMode.CASH) {
            platform = PaymentPlatform.CASH_COUNTER;
        } else if (platform == null || platform == PaymentPlatform.CASH_COUNTER) {
            platform = PaymentPlatform.UPI_OTHER;
        }

        // Owner-recorded payments (Cash or Online) and Customer Online UPI payments settle immediately.
        // Customer-submitted Cash requests stay PENDING_VERIFICATION until workshop confirms cash receipt.
        boolean confirmImmediately = isOwner || mode == PaymentMode.ONLINE;
        PaymentStatus paymentStatus = confirmImmediately ? PaymentStatus.CONFIRMED : PaymentStatus.PENDING_VERIFICATION;

        String txRef = trimToNull(request.getTransactionReference());
        if (txRef == null) {
            String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            txRef = mode == PaymentMode.CASH ? "CASH-" + suffix : "UPI-" + suffix;
        }

        BigDecimal newPaid = confirmImmediately ? currentPaid.add(amount) : currentPaid;
        BigDecimal balanceAfter = totalAmount.subtract(newPaid).max(BigDecimal.ZERO);

        String previousStatus = order.getStatus().name();
        if (confirmImmediately) {
            order.setPaidAmount(newPaid);
            if (order.getStatus() == OrderStatus.QUOTATION_ACCEPTED) {
                order.setStatus(OrderStatus.ADVANCE_RECEIVED);
            }
        }
        order.setUpdatedBy(actorId);
        Order savedOrder = orderRepository.save(order);

        Instant now = Instant.now();
        String receiptNumber = generateReceiptNumber();
        String platformLabel = OrderPaymentResponse.formatPlatformLabel(platform);
        String defaultNote = mode == PaymentMode.CASH
                ? (confirmImmediately
                        ? "Cash payment of Rs. " + amount + " received (Receipt " + receiptNumber + ")."
                        : "Customer initiated Cash payment of Rs. " + amount + " — awaiting workshop confirmation.")
                : "Online " + platformLabel + " payment of Rs. " + amount + " confirmed (Ref: " + txRef + ").";

        String noteText = trimToNull(request.getCustomerNote()) != null
                ? request.getCustomerNote().trim()
                : defaultNote;

        OrderPayment payment = paymentRepository.save(OrderPayment.builder()
                .receiptNumber(receiptNumber)
                .order(savedOrder)
                .customer(savedOrder.getCustomer())
                .amount(amount)
                .paymentMode(mode)
                .paymentPlatform(platform)
                .transactionReference(txRef)
                .status(paymentStatus)
                .balanceAfter(balanceAfter)
                .notes(noteText)
                .recordedByUserId(actorId)
                .verifiedByUserId(confirmImmediately ? actorId : null)
                .paidAt(now)
                .verifiedAt(confirmImmediately ? now : null)
                .build());

        if (confirmImmediately) {
            historyRepository.save(OrderStatusHistory.builder()
                    .order(savedOrder)
                    .fromStatus(previousStatus)
                    .toStatus(savedOrder.getStatus().name())
                    .customerNote(noteText)
                    .internalNote(trimToNull(request.getInternalNote()))
                    .changedBy(actorId)
                    .build());
        }

        notificationService.notifyUser(
                savedOrder.getCustomer(),
                (confirmImmediately ? "Payment Receipt " : "Cash Entry ") + receiptNumber,
                mode == PaymentMode.CASH
                        ? (confirmImmediately
                                ? "Cash payment of Rs. " + amount + " confirmed for " + savedOrder.getOrderNumber() + "."
                                : "Cash payment request of Rs. " + amount + " submitted for " + savedOrder.getOrderNumber() + ".")
                        : platformLabel + " payment of Rs. " + amount + " confirmed for " + savedOrder.getOrderNumber() + ". Balance: Rs. " + balanceAfter,
                "ORDER",
                savedOrder.getId()
        );

        notificationService.notifyOwners(
                (confirmImmediately ? "Payment Received: " : "Cash Verification Needed: ") + savedOrder.getOrderNumber(),
                savedOrder.getCustomer().getFullName() + " • " + platformLabel + " Rs. " + amount
                        + " (" + receiptNumber + ")",
                "ORDER",
                savedOrder.getId()
        );

        WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);
        return OrderPaymentResponse.from(payment, workshop);
    }

    @Transactional(readOnly = true)
    public List<OrderPaymentResponse> listOrderPayments(Long orderId) {
        if (!securityUtil.isOwner() && securityUtil.isWorker()) {
            throw new AccessDeniedException("Workshop staff cannot view order payments");
        }
        findAuthorizedOrder(orderId);
        WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);
        return paymentRepository.findAllByOrderIdOrderByPaidAtDescIdDesc(orderId)
                .stream()
                .map(p -> OrderPaymentResponse.from(p, workshop))
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentLedgerSummaryResponse listLedger(PaymentMode modeFilter, PaymentPlatform platformFilter, PaymentStatus statusFilter) {
        boolean isOwner = securityUtil.isOwner();
        if (!isOwner && securityUtil.isWorker()) {
            throw new AccessDeniedException("Workshop staff cannot access payment ledger");
        }
        Long currentUserId = securityUtil.requireCurrentUserId();
        List<OrderPayment> all = isOwner
                ? paymentRepository.findAllByOrderByPaidAtDescIdDesc()
                : paymentRepository.findAllByCustomerIdOrderByPaidAtDescIdDesc(currentUserId);

        WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);

        BigDecimal totalConfirmed = BigDecimal.ZERO;
        BigDecimal totalCash = BigDecimal.ZERO;
        BigDecimal totalOnline = BigDecimal.ZERO;
        BigDecimal pendingCash = BigDecimal.ZERO;
        int pendingCount = 0;

        for (OrderPayment p : all) {
            if (p.getStatus() == PaymentStatus.CONFIRMED) {
                totalConfirmed = totalConfirmed.add(p.getAmount());
                if (p.getPaymentMode() == PaymentMode.CASH) {
                    totalCash = totalCash.add(p.getAmount());
                } else {
                    totalOnline = totalOnline.add(p.getAmount());
                }
            } else if (p.getStatus() == PaymentStatus.PENDING_VERIFICATION) {
                pendingCash = pendingCash.add(p.getAmount());
                pendingCount++;
            }
        }

        List<OrderPaymentResponse> filtered = all.stream()
                .filter(p -> modeFilter == null || p.getPaymentMode() == modeFilter)
                .filter(p -> platformFilter == null || p.getPaymentPlatform() == platformFilter)
                .filter(p -> statusFilter == null || p.getStatus() == statusFilter)
                .map(p -> OrderPaymentResponse.from(p, workshop))
                .toList();

        return PaymentLedgerSummaryResponse.builder()
                .totalConfirmedAmount(totalConfirmed)
                .totalCashAmount(totalCash)
                .totalOnlineAmount(totalOnline)
                .pendingCashAmount(pendingCash)
                .pendingCount(pendingCount)
                .totalCount(filtered.size())
                .items(filtered)
                .build();
    }

    @Transactional(readOnly = true)
    public OrderPaymentResponse getPaymentReceipt(Long paymentId) {
        boolean isOwner = securityUtil.isOwner();
        if (!isOwner && securityUtil.isWorker()) {
            throw new AccessDeniedException("Workshop staff cannot access payment receipts");
        }
        OrderPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment receipt not found: " + paymentId));
        Long currentUserId = securityUtil.requireCurrentUserId();
        if (!isOwner && !payment.getCustomer().getId().equals(currentUserId)) {
            throw new AccessDeniedException("You do not have permission to view this receipt");
        }
        WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);
        return OrderPaymentResponse.from(payment, workshop);
    }

    @Transactional
    public OrderPaymentResponse verifyPayment(Long paymentId, PaymentVerifyRequest request) {
        if (!securityUtil.isOwner()) {
            throw new AccessDeniedException("Only the workshop owner can verify payments");
        }
        Long ownerId = securityUtil.requireCurrentUserId();
        OrderPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found: " + paymentId));
        Order order = payment.getOrder();
        BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal currentPaid = order.getPaidAmount() != null ? order.getPaidAmount() : BigDecimal.ZERO;

        PaymentStatus prevStatus = payment.getStatus();
        Instant now = Instant.now();

        if (request.isApproved()) {
            if (prevStatus == PaymentStatus.CONFIRMED) {
                WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);
                return OrderPaymentResponse.from(payment, workshop);
            }
            BigDecimal newPaid = currentPaid.add(payment.getAmount());
            if (newPaid.compareTo(totalAmount) > 0) {
                throw new BadRequestException("Approving exceeds total order amount (" + totalAmount + ")");
            }
            String prevOrderStatus = order.getStatus().name();
            order.setPaidAmount(newPaid);
            if (order.getStatus() == OrderStatus.QUOTATION_ACCEPTED) {
                order.setStatus(OrderStatus.ADVANCE_RECEIVED);
            }
            order.setUpdatedBy(ownerId);
            orderRepository.save(order);

            BigDecimal balanceAfter = totalAmount.subtract(newPaid).max(BigDecimal.ZERO);
            payment.setStatus(PaymentStatus.CONFIRMED);
            payment.setBalanceAfter(balanceAfter);
            payment.setVerifiedByUserId(ownerId);
            payment.setVerifiedAt(now);
            if (trimToNull(request.getNote()) != null) {
                payment.setNotes(request.getNote().trim());
            }

            historyRepository.save(OrderStatusHistory.builder()
                    .order(order)
                    .fromStatus(prevOrderStatus)
                    .toStatus(order.getStatus().name())
                    .customerNote("Cash payment of Rs. " + payment.getAmount() + " verified (Receipt " + payment.getReceiptNumber() + ").")
                    .changedBy(ownerId)
                    .build());

            notificationService.notifyUser(
                    order.getCustomer(),
                    "Payment Verified: " + payment.getReceiptNumber(),
                    "Workshop confirmed Rs. " + payment.getAmount() + " for " + order.getOrderNumber() + ". Balance: Rs. " + balanceAfter,
                    "ORDER",
                    order.getId()
            );
        } else {
            if (prevStatus == PaymentStatus.CONFIRMED) {
                BigDecimal newPaid = currentPaid.subtract(payment.getAmount()).max(BigDecimal.ZERO);
                order.setPaidAmount(newPaid);
                order.setUpdatedBy(ownerId);
                orderRepository.save(order);
            }
            payment.setStatus(PaymentStatus.REJECTED);
            payment.setVerifiedByUserId(ownerId);
            payment.setVerifiedAt(now);
            if (trimToNull(request.getNote()) != null) {
                payment.setNotes(request.getNote().trim());
            }

            notificationService.notifyUser(
                    order.getCustomer(),
                    "Payment Entry Declined: " + payment.getReceiptNumber(),
                    "Entry of Rs. " + payment.getAmount() + " for " + order.getOrderNumber() + " was marked rejected by workshop.",
                    "ORDER",
                    order.getId()
            );
        }

        OrderPayment saved = paymentRepository.save(payment);
        WorkshopSettings workshop = workshopSettingsRepository.findFirstByOrderByIdAsc().orElse(null);
        return OrderPaymentResponse.from(saved, workshop);
    }

    public Order findAuthorizedOrder(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        if (securityUtil.isOwner()) {
            return order;
        }
        Long currentUserId = securityUtil.requireCurrentUserId();
        if (securityUtil.isWorker()) {
            List<Long> batchIds = getWorkerBatchIds(currentUserId);
            if (taskRepository.existsAssignmentForOrder(id, currentUserId, !batchIds.isEmpty(), batchIds)) {
                return order;
            }
            throw new AccessDeniedException("This order is not assigned to you or your batch");
        }
        if (!order.getCustomer().getId().equals(currentUserId)) {
            throw new AccessDeniedException("You do not have permission to access this order");
        }
        return order;
    }

    private List<Long> getWorkerBatchIds(Long workerId) {
        return batchMemberRepository.findAllByWorkerId(workerId).stream()
                .map(m -> m.getBatch().getId())
                .toList();
    }

    private String generateOrderNumber() {
        int year = Year.now().getValue();
        long seq = orderRepository.count() + 1;
        String candidate = String.format("JMJ-ORD-%d-%04d", year, seq);
        while (orderRepository.existsByOrderNumber(candidate)) {
            seq++;
            candidate = String.format("JMJ-ORD-%d-%04d", year, seq);
        }
        return candidate;
    }

    private String generateReceiptNumber() {
        long seq = paymentRepository.count() + 1;
        String candidate = String.format("JMJ-RCP-%06d", seq);
        while (paymentRepository.existsByReceiptNumber(candidate)) {
            seq++;
            candidate = String.format("JMJ-RCP-%06d", seq);
        }
        return candidate;
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
