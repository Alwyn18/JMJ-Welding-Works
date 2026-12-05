package com.jmjwelding.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Page<Order> findAllByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);
    Page<Order> findAllByIdInOrderByCreatedAtDesc(Collection<Long> ids, Pageable pageable);
    Page<Order> findAllByIdInAndStatusOrderByCreatedAtDesc(Collection<Long> ids, OrderStatus status, Pageable pageable);
    Page<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Order> findAllByStatusOrderByCreatedAtDesc(OrderStatus status, Pageable pageable);
    Optional<Order> findByQuotationId(Long quotationId);
    boolean existsByOrderNumber(String orderNumber);
    long countByStatus(OrderStatus status);
    long countByStatusNotIn(java.util.List<OrderStatus> statuses);
}
