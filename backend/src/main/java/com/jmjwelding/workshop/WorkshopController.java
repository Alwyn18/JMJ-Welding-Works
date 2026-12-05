package com.jmjwelding.workshop;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workshop")
@RequiredArgsConstructor
public class WorkshopController {

    private final WorkshopSettingsRepository repository;

    @GetMapping("/info")
    public ResponseEntity<ApiResponse<WorkshopSettings>> getWorkshopInfo() {
        WorkshopSettings settings = repository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new ResourceNotFoundException("Workshop settings not initialized"));
        return ResponseEntity.ok(ApiResponse.ok(settings));
    }

    @PutMapping("/info")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<WorkshopSettings>> updateWorkshopInfo(@RequestBody WorkshopSettings incoming) {
        WorkshopSettings existing = repository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new ResourceNotFoundException("Workshop settings not initialized"));
        existing.setTagline(incoming.getTagline());
        existing.setAboutText(incoming.getAboutText());
        existing.setExperienceYears(incoming.getExperienceYears());
        existing.setPhoneNumber(incoming.getPhoneNumber());
        existing.setWhatsappNumber(incoming.getWhatsappNumber());
        existing.setGoogleMapsUrl(incoming.getGoogleMapsUrl());
        existing.setWorkingHours(incoming.getWorkingHours());
        if (incoming.getUpiId() != null && !incoming.getUpiId().isBlank()) {
            existing.setUpiId(incoming.getUpiId().trim());
        }
        if (incoming.getUpiDisplayName() != null && !incoming.getUpiDisplayName().isBlank()) {
            existing.setUpiDisplayName(incoming.getUpiDisplayName().trim());
        }
        existing.setSpecialities(incoming.getSpecialities());
        return ResponseEntity.ok(ApiResponse.ok("Workshop profile updated", repository.save(existing)));
    }
}
