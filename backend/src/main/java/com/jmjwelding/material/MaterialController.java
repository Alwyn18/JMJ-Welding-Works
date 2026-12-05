package com.jmjwelding.material;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.material.dto.MaterialRequest;
import com.jmjwelding.material.dto.MaterialResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/materials")
@RequiredArgsConstructor
public class MaterialController {

    private final MaterialService materialService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<MaterialResponse>>> list(
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        return ResponseEntity.ok(ApiResponse.ok(materialService.listMaterials(includeInactive)));
    }

    @GetMapping("/{idOrCode}")
    public ResponseEntity<ApiResponse<MaterialResponse>> get(@PathVariable String idOrCode) {
        return ResponseEntity.ok(ApiResponse.ok(materialService.getMaterial(idOrCode)));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<MaterialResponse>> create(@Valid @RequestBody MaterialRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Material created", materialService.createMaterial(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<MaterialResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody MaterialRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Material updated", materialService.updateMaterial(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> deactivate(@PathVariable Long id) {
        materialService.deactivateMaterial(id);
        return ResponseEntity.ok(ApiResponse.ok("Material deactivated", null));
    }
}
