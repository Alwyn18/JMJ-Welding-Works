package com.jmjwelding.order;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderPaymentRepository extends JpaRepository<OrderPayment, Long> {
    List<OrderPayment> findAllByOrderIdOrderByPaidAtDescIdDesc(Long orderId);
    List<OrderPayment> findAllByCustomerIdOrderByPaidAtDescIdDesc(Long customerId);
    List<OrderPayment> findAllByOrderByPaidAtDescIdDesc();
    boolean existsByReceiptNumber(String receiptNumber);
}
