package com.jmjwelding.order;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.order.dto.OrderPaymentResponse;
import com.jmjwelding.order.dto.PaymentLedgerSummaryResponse;
import com.jmjwelding.order.dto.PaymentVerifyRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final OrderService orderService;

    @GetMapping("/ledger")
    @PreAuthorize("hasAnyRole('OWNER','CUSTOMER')")
    public ResponseEntity<ApiResponse<PaymentLedgerSummaryResponse>> ledger(
            @RequestParam(required = false) PaymentMode mode,
            @RequestParam(required = false) PaymentPlatform platform,
            @RequestParam(required = false) PaymentStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.listLedger(mode, platform, status)));
    }

    @GetMapping("/{paymentId}")
    @PreAuthorize("hasAnyRole('OWNER','CUSTOMER')")
    public ResponseEntity<ApiResponse<OrderPaymentResponse>> receipt(@PathVariable Long paymentId) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getPaymentReceipt(paymentId)));
    }

    @PatchMapping("/{paymentId}/verify")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<OrderPaymentResponse>> verify(
            @PathVariable Long paymentId,
            @RequestBody PaymentVerifyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Payment verification updated", orderService.verifyPayment(paymentId, request)));
    }
}
