package com.jmjwelding.order;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.order.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int clamped = Math.min(Math.max(size, 1), 100);
        return ResponseEntity.ok(ApiResponse.ok(
                orderService.listOrders(status, PageRequest.of(Math.max(page, 0), clamped))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getOrder(id)));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<ApiResponse<List<OrderStatusHistoryResponse>>> history(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getOrderHistory(id)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<OrderResponse>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Order status updated", orderService.updateOrderStatus(id, request)));
    }

    @GetMapping("/{id}/payments")
    public ResponseEntity<ApiResponse<List<OrderPaymentResponse>>> payments(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.listOrderPayments(id)));
    }

    @PostMapping("/{id}/payments")
    @PreAuthorize("hasAnyRole('OWNER','CUSTOMER')")
    public ResponseEntity<ApiResponse<OrderPaymentResponse>> recordPayment(
            @PathVariable Long id,
            @Valid @RequestBody OrderPaymentUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Payment recorded", orderService.recordPayment(id, request)));
    }
}
