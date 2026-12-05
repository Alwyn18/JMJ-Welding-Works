package com.jmjwelding.user;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.user.dto.BatchMembersRequest;
import com.jmjwelding.user.dto.WorkerBatchRequest;
import com.jmjwelding.user.dto.WorkerBatchResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batches")
@RequiredArgsConstructor
public class BatchController {

    private final BatchService batchService;

    @GetMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<List<WorkerBatchResponse>>> listAll() {
        return ResponseEntity.ok(ApiResponse.ok(batchService.listAllBatches()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('OWNER','WORKER')")
    public ResponseEntity<ApiResponse<List<WorkerBatchResponse>>> listMy() {
        return ResponseEntity.ok(ApiResponse.ok(batchService.listMyBatches()));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkerBatchResponse>> create(@Valid @RequestBody WorkerBatchRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Worker batch created", batchService.createBatch(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkerBatchResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody WorkerBatchRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Worker batch updated", batchService.updateBatch(id, request)));
    }

    @PutMapping("/{id}/members")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkerBatchResponse>> updateMembers(
            @PathVariable Long id,
            @Valid @RequestBody BatchMembersRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Batch members updated", batchService.updateMembers(id, request)));
    }
}
