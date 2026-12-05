package com.jmjwelding.user;

import com.jmjwelding.auth.dto.UserProfileResponse;
import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.user.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserProfileResponse>> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Profile updated", profileService.updateCurrentProfile(request)));
    }

    @GetMapping("/addresses")
    public ResponseEntity<ApiResponse<List<AddressResponse>>> listAddresses() {
        return ResponseEntity.ok(ApiResponse.ok(profileService.listMyAddresses()));
    }

    @PostMapping("/addresses")
    public ResponseEntity<ApiResponse<AddressResponse>> createAddress(
            @Valid @RequestBody AddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Address saved", profileService.createAddress(request)));
    }

    @PutMapping("/addresses/{id}")
    public ResponseEntity<ApiResponse<AddressResponse>> updateAddress(
            @PathVariable Long id,
            @Valid @RequestBody AddressRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Address updated", profileService.updateAddress(id, request)));
    }

    @DeleteMapping("/addresses/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAddress(@PathVariable Long id) {
        profileService.deleteAddress(id);
        return ResponseEntity.ok(ApiResponse.ok("Address deleted", null));
    }

    @GetMapping("/workers")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<List<WorkerResponse>>> listWorkers() {
        return ResponseEntity.ok(ApiResponse.ok(profileService.listWorkers()));
    }

    @PostMapping("/workers")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkerResponse>> createWorker(
            @Valid @RequestBody CreateWorkerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Worker account created", profileService.createWorker(request)));
    }

    @PutMapping("/workers/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkerResponse>> updateWorker(
            @PathVariable Long id,
            @Valid @RequestBody UpdateWorkerRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Worker updated", profileService.updateWorker(id, request)));
    }
}
