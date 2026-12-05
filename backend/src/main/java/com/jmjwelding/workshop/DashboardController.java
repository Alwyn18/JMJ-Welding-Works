package com.jmjwelding.workshop;

import com.jmjwelding.catalogue.ProductRepository;
import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.enquiry.EnquiryRepository;
import com.jmjwelding.enquiry.EnquiryStatus;
import com.jmjwelding.order.OrderRepository;
import com.jmjwelding.order.OrderStatus;
import com.jmjwelding.quotation.QuotationRepository;
import com.jmjwelding.quotation.QuotationStatus;
import com.jmjwelding.task.ProjectTaskRepository;
import com.jmjwelding.task.TaskStatus;
import com.jmjwelding.user.WorkerProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final EnquiryRepository enquiryRepository;
    private final QuotationRepository quotationRepository;
    private final OrderRepository orderRepository;
    private final ProjectTaskRepository taskRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final ProductRepository productRepository;

    @GetMapping("/summary")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> summary() {
        Map<String, Long> data = new LinkedHashMap<>();
        data.put("openEnquiries", enquiryRepository.countByDeletedAtIsNullAndStatusIn(
                List.of(EnquiryStatus.NEW, EnquiryStatus.REVIEWING, EnquiryStatus.SITE_MEASUREMENT_PENDING, EnquiryStatus.MEASUREMENT_COMPLETED)));
        data.put("totalEnquiries", enquiryRepository.countByDeletedAtIsNull());
        data.put("pendingQuotations", quotationRepository.countByStatusIn(
                List.of(QuotationStatus.DRAFT, QuotationStatus.SENT, QuotationStatus.MODIFICATION_REQUESTED, QuotationStatus.REVISED)));
        data.put("activeOrders", orderRepository.countByStatusNotIn(
                List.of(OrderStatus.COMPLETED, OrderStatus.CANCELLED)));
        data.put("completedOrders", orderRepository.countByStatus(OrderStatus.COMPLETED));
        data.put("pendingTaskApprovals", taskRepository.countByStatus(TaskStatus.PENDING_OWNER_APPROVAL));
        data.put("issueTasks", taskRepository.countByStatus(TaskStatus.ISSUE_REPORTED));
        data.put("workersCount", (long) workerProfileRepository.findAllByUserDeletedAtIsNullOrderByIdAsc().size());
        data.put("productsCount", productRepository.countByDeletedAtIsNull());
        return ResponseEntity.ok(ApiResponse.ok(data));
    }
}
