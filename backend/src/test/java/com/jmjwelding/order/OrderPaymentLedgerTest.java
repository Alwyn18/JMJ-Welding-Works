package com.jmjwelding.order;

import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.enquiry.Enquiry;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.order.dto.OrderPaymentResponse;
import com.jmjwelding.order.dto.OrderPaymentUpdateRequest;
import com.jmjwelding.order.dto.PaymentLedgerSummaryResponse;
import com.jmjwelding.order.dto.PaymentVerifyRequest;
import com.jmjwelding.quotation.Quotation;
import com.jmjwelding.task.ProjectTaskRepository;
import com.jmjwelding.user.User;
import com.jmjwelding.user.WorkerBatchMemberRepository;
import com.jmjwelding.workshop.WorkshopSettings;
import com.jmjwelding.workshop.WorkshopSettingsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderPaymentLedgerTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderStatusHistoryRepository historyRepository;
    @Mock
    private OrderPaymentRepository paymentRepository;
    @Mock
    private ProjectTaskRepository taskRepository;
    @Mock
    private WorkerBatchMemberRepository batchMemberRepository;
    @Mock
    private WorkshopSettingsRepository workshopSettingsRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private SecurityUtil securityUtil;

    @InjectMocks
    private OrderService orderService;

    private User customer;
    private Order order;
    private WorkshopSettings workshop;

    @BeforeEach
    void setUp() {
        customer = User.builder().id(10L).fullName("Suresh Gowda").mobileNumber("9880011223").build();
        Enquiry enquiry = Enquiry.builder().id(20L).title("SS 304 Balcony Railing").customer(customer).build();
        Quotation quotation = Quotation.builder().id(30L).quotationNumber("JMJ-QT-2026-0001").enquiry(enquiry).customer(customer).build();
        order = Order.builder()
                .id(40L)
                .orderNumber("JMJ-ORD-2026-0001")
                .enquiry(enquiry)
                .quotation(quotation)
                .customer(customer)
                .totalAmount(new BigDecimal("50000.00"))
                .paidAmount(BigDecimal.ZERO)
                .status(OrderStatus.QUOTATION_ACCEPTED)
                .build();
        workshop = WorkshopSettings.builder()
                .id(1L)
                .workshopName("J M J Welding Works")
                .phoneNumber("9999999999")
                .upiId("jmjweldingworks@oksbi")
                .build();
    }

    @Test
    void customerOnlineUpiPaymentConfirmsImmediatelyAndGeneratesReceipt() {
        when(orderRepository.findById(40L)).thenReturn(Optional.of(order));
        when(securityUtil.requireCurrentUserId()).thenReturn(10L);
        when(securityUtil.isOwner()).thenReturn(false);
        when(securityUtil.isWorker()).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentRepository.count()).thenReturn(0L);
        when(paymentRepository.existsByReceiptNumber("JMJ-RCP-000001")).thenReturn(false);
        when(paymentRepository.save(any(OrderPayment.class))).thenAnswer(i -> {
            OrderPayment p = i.getArgument(0);
            p.setId(101L);
            return p;
        });
        when(workshopSettingsRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(workshop));

        OrderPaymentUpdateRequest req = new OrderPaymentUpdateRequest();
        req.setAmount(new BigDecimal("15000.00"));
        req.setPaymentMode(PaymentMode.ONLINE);
        req.setPaymentPlatform(PaymentPlatform.PHONEPE);
        req.setTransactionReference("UTR445566778899");

        OrderPaymentResponse res = orderService.recordPayment(40L, req);

        assertEquals(PaymentStatus.CONFIRMED, res.getStatus());
        assertEquals(PaymentMode.ONLINE, res.getPaymentMode());
        assertEquals(PaymentPlatform.PHONEPE, res.getPaymentPlatform());
        assertEquals("PhonePe", res.getPaymentPlatformLabel());
        assertEquals("JMJ-RCP-000001", res.getReceiptNumber());
        assertEquals(new BigDecimal("15000.00"), res.getOrderPaidAmount());
        assertEquals(new BigDecimal("35000.00"), res.getOrderBalanceAfter());
        assertEquals(OrderStatus.ADVANCE_RECEIVED, order.getStatus());
        verify(notificationService).notifyUser(eq(customer), anyString(), anyString(), eq("ORDER"), eq(40L));
        verify(notificationService).notifyOwners(anyString(), anyString(), eq("ORDER"), eq(40L));
    }

    @Test
    void customerCashRequestWaitsForOwnerConfirmationThenUpdatesPaidAmount() {
        when(orderRepository.findById(40L)).thenReturn(Optional.of(order));
        when(securityUtil.requireCurrentUserId()).thenReturn(10L);
        when(securityUtil.isOwner()).thenReturn(false);
        when(securityUtil.isWorker()).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentRepository.count()).thenReturn(1L);
        when(paymentRepository.existsByReceiptNumber("JMJ-RCP-000002")).thenReturn(false);
        when(paymentRepository.save(any(OrderPayment.class))).thenAnswer(i -> {
            OrderPayment p = i.getArgument(0);
            p.setId(102L);
            return p;
        });
        when(workshopSettingsRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(workshop));

        OrderPaymentUpdateRequest req = new OrderPaymentUpdateRequest();
        req.setAmount(new BigDecimal("10000.00"));
        req.setPaymentMode(PaymentMode.CASH);

        OrderPaymentResponse pendingRes = orderService.recordPayment(40L, req);
        assertEquals(PaymentStatus.PENDING_VERIFICATION, pendingRes.getStatus());
        assertEquals(BigDecimal.ZERO, order.getPaidAmount());

        OrderPayment stored = OrderPayment.builder()
                .id(102L)
                .receiptNumber("JMJ-RCP-000002")
                .order(order)
                .customer(customer)
                .amount(new BigDecimal("10000.00"))
                .paymentMode(PaymentMode.CASH)
                .paymentPlatform(PaymentPlatform.CASH_COUNTER)
                .status(PaymentStatus.PENDING_VERIFICATION)
                .balanceAfter(new BigDecimal("50000.00"))
                .build();

        when(securityUtil.isOwner()).thenReturn(true);
        when(securityUtil.requireCurrentUserId()).thenReturn(1L);
        when(paymentRepository.findById(102L)).thenReturn(Optional.of(stored));

        PaymentVerifyRequest verifyReq = new PaymentVerifyRequest();
        verifyReq.setApproved(true);
        verifyReq.setNote("Cash received at workshop counter");

        OrderPaymentResponse confirmedRes = orderService.verifyPayment(102L, verifyReq);
        assertEquals(PaymentStatus.CONFIRMED, confirmedRes.getStatus());
        assertEquals(new BigDecimal("10000.00"), order.getPaidAmount());
        assertEquals(new BigDecimal("40000.00"), confirmedRes.getOrderBalanceAfter());
        assertEquals(OrderStatus.ADVANCE_RECEIVED, order.getStatus());
    }

    @Test
    void rejectsOverpaymentAndBlocksWorkersFromLedger() {
        when(orderRepository.findById(40L)).thenReturn(Optional.of(order));
        when(securityUtil.requireCurrentUserId()).thenReturn(1L);
        when(securityUtil.isOwner()).thenReturn(true);

        OrderPaymentUpdateRequest overpay = new OrderPaymentUpdateRequest();
        overpay.setAmount(new BigDecimal("60000.00"));
        overpay.setPaymentMode(PaymentMode.CASH);

        assertThrows(BadRequestException.class, () -> orderService.recordPayment(40L, overpay));

        when(securityUtil.isOwner()).thenReturn(false);
        when(securityUtil.isWorker()).thenReturn(true);
        assertThrows(AccessDeniedException.class, () -> orderService.listLedger(null, null, null));
    }

    @Test
    void summarizesCashOnlineAndPendingTotalsInLedger() {
        OrderPayment p1 = OrderPayment.builder()
                .id(1L).receiptNumber("JMJ-RCP-000001").order(order).customer(customer)
                .amount(new BigDecimal("12000.00")).paymentMode(PaymentMode.ONLINE).paymentPlatform(PaymentPlatform.GOOGLE_PAY)
                .status(PaymentStatus.CONFIRMED).balanceAfter(new BigDecimal("38000.00")).build();
        OrderPayment p2 = OrderPayment.builder()
                .id(2L).receiptNumber("JMJ-RCP-000002").order(order).customer(customer)
                .amount(new BigDecimal("8000.00")).paymentMode(PaymentMode.CASH).paymentPlatform(PaymentPlatform.CASH_COUNTER)
                .status(PaymentStatus.CONFIRMED).balanceAfter(new BigDecimal("30000.00")).build();
        OrderPayment p3 = OrderPayment.builder()
                .id(3L).receiptNumber("JMJ-RCP-000003").order(order).customer(customer)
                .amount(new BigDecimal("5000.00")).paymentMode(PaymentMode.CASH).paymentPlatform(PaymentPlatform.CASH_COUNTER)
                .status(PaymentStatus.PENDING_VERIFICATION).balanceAfter(new BigDecimal("30000.00")).build();

        when(securityUtil.isOwner()).thenReturn(true);
        when(securityUtil.requireCurrentUserId()).thenReturn(1L);
        when(paymentRepository.findAllByOrderByPaidAtDescIdDesc()).thenReturn(List.of(p3, p2, p1));
        when(workshopSettingsRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(workshop));

        PaymentLedgerSummaryResponse summary = orderService.listLedger(null, null, null);
        assertEquals(new BigDecimal("20000.00"), summary.getTotalConfirmedAmount());
        assertEquals(new BigDecimal("8000.00"), summary.getTotalCashAmount());
        assertEquals(new BigDecimal("12000.00"), summary.getTotalOnlineAmount());
        assertEquals(new BigDecimal("5000.00"), summary.getPendingCashAmount());
        assertEquals(1, summary.getPendingCount());
        assertEquals(3, summary.getTotalCount());
    }
}
