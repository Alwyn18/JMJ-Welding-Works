package com.jmjwelding.task;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.task.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @GetMapping("/tasks")
    @PreAuthorize("hasAnyRole('OWNER','WORKER')")
    public ResponseEntity<ApiResponse<List<ProjectTaskResponse>>> listTasks(
            @RequestParam(required = false) Long orderId,
            @RequestParam(required = false) Long workerId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) TaskStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(taskService.listTasks(orderId, workerId, batchId, status)));
    }

    @PostMapping("/tasks")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProjectTaskResponse>> createTask(
            @Valid @RequestBody ProjectTaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Task assigned", taskService.createTask(request)));
    }

    @PatchMapping("/tasks/{id}/status")
    @PreAuthorize("hasAnyRole('OWNER','WORKER')")
    public ResponseEntity<ApiResponse<ProjectTaskResponse>> updateTaskStatus(
            @PathVariable Long id,
            @Valid @RequestBody TaskStatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Task status updated",
                taskService.updateTaskStatus(id, request)));
    }

    @GetMapping("/orders/{orderId}/updates")
    public ResponseEntity<ApiResponse<List<ProjectUpdateResponse>>> listOrderUpdates(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.ok(taskService.listOrderUpdates(orderId)));
    }

    @PostMapping("/updates")
    @PreAuthorize("hasAnyRole('OWNER','WORKER')")
    public ResponseEntity<ApiResponse<ProjectUpdateResponse>> createUpdate(
            @Valid @RequestBody ProjectUpdateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Update posted", taskService.createUpdate(request)));
    }

    @PostMapping(value = "/updates/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('OWNER','WORKER')")
    public ResponseEntity<ApiResponse<ProjectUpdateResponse>> uploadUpdate(
            @RequestParam Long orderId,
            @RequestParam(required = false) Long taskId,
            @RequestParam(defaultValue = "PHOTO") ProjectUpdateType updateType,
            @RequestParam(required = false) String message,
            @RequestParam(defaultValue = "false") boolean visibleToCustomer,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Photo update posted",
                        taskService.uploadAndCreateUpdate(orderId, taskId, updateType, message, visibleToCustomer, file)));
    }

    @PatchMapping("/updates/{id}/visibility")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProjectUpdateResponse>> updateVisibility(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {
        boolean visible = Boolean.TRUE.equals(body.get("visibleToCustomer"));
        return ResponseEntity.ok(ApiResponse.ok("Update visibility changed",
                taskService.updateVisibility(id, visible)));
    }
}
