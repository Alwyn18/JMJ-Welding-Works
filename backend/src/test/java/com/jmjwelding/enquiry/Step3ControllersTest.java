package com.jmjwelding.enquiry;

import com.jmjwelding.catalogue.ProductRepository;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.notification.NotificationController;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.order.OrderController;
import com.jmjwelding.order.OrderRepository;
import com.jmjwelding.order.OrderService;
import com.jmjwelding.quotation.QuotationController;
import com.jmjwelding.quotation.QuotationRepository;
import com.jmjwelding.quotation.QuotationService;
import com.jmjwelding.security.CustomUserDetailsService;
import com.jmjwelding.security.JwtService;
import com.jmjwelding.security.SecurityConfig;
import com.jmjwelding.task.ProjectTaskRepository;
import com.jmjwelding.task.TaskController;
import com.jmjwelding.task.TaskService;
import com.jmjwelding.user.BatchController;
import com.jmjwelding.user.BatchService;
import com.jmjwelding.user.ProfileController;
import com.jmjwelding.user.ProfileService;
import com.jmjwelding.user.WorkerProfileRepository;
import com.jmjwelding.workshop.DashboardController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        ProfileController.class,
        EnquiryController.class,
        QuotationController.class,
        OrderController.class,
        TaskController.class,
        NotificationController.class,
        DashboardController.class,
        BatchController.class
})
@Import(SecurityConfig.class)
class Step3ControllersTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private ProfileService profileService;
    @MockitoBean private EnquiryService enquiryService;
    @MockitoBean private QuotationService quotationService;
    @MockitoBean private OrderService orderService;
    @MockitoBean private TaskService taskService;
    @MockitoBean private BatchService batchService;
    @MockitoBean private NotificationService notificationService;
    @MockitoBean private EnquiryRepository enquiryRepository;
    @MockitoBean private QuotationRepository quotationRepository;
    @MockitoBean private OrderRepository orderRepository;
    @MockitoBean private ProjectTaskRepository taskRepository;
    @MockitoBean private WorkerProfileRepository workerProfileRepository;
    @MockitoBean private ProductRepository productRepository;
    @MockitoBean private JwtService jwtService;
    @MockitoBean private CustomUserDetailsService userDetailsService;

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCanListEnquiriesButCannotAccessDashboardOrCreateQuotation() throws Exception {
        when(enquiryService.listEnquiries(isNull(), isNull(), any()))
                .thenReturn(PageResponse.<com.jmjwelding.enquiry.dto.EnquiryResponse>builder()
                        .items(List.of()).page(0).size(20).totalElements(0).totalPages(0).last(true).build());

        mockMvc.perform(get("/api/enquiries"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/quotations")
                        .contentType("application/json")
                        .content("{\"enquiryId\":1,\"items\":[{\"itemType\":\"MATERIAL\",\"description\":\"MS\",\"quantity\":1,\"unitRate\":100}]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "WORKER")
    void workerCanListTasksAndMyBatchesButCannotSeeEnquiriesQuotationsOrOwnerRoutes() throws Exception {
        when(taskService.listTasks(isNull(), isNull(), isNull(), isNull())).thenReturn(List.of());
        when(batchService.listMyBatches()).thenReturn(List.of());

        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/batches/my"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/enquiries"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/quotations"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/batches"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/tasks")
                        .contentType("application/json")
                        .content("{\"orderId\":1,\"title\":\"Cut gate\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void ownerCanFetchDashboardSummary() throws Exception {
        when(enquiryRepository.countByDeletedAtIsNullAndStatusIn(any())).thenReturn(2L);
        when(enquiryRepository.countByDeletedAtIsNull()).thenReturn(5L);
        when(quotationRepository.countByStatusIn(any())).thenReturn(1L);
        when(orderRepository.countByStatusNotIn(any())).thenReturn(3L);
        when(orderRepository.countByStatus(any())).thenReturn(1L);
        when(taskRepository.countByStatus(any())).thenReturn(0L);
        when(workerProfileRepository.findAllByUserDeletedAtIsNullOrderByIdAsc()).thenReturn(List.of());
        when(productRepository.countByDeletedAtIsNull()).thenReturn(5L);

        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.openEnquiries").value(2))
                .andExpect(jsonPath("$.data.productsCount").value(5));
    }
}
