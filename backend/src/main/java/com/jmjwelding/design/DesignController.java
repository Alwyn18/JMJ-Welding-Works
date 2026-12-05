package com.jmjwelding.design;

import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.design.dto.DesignImageRequest;
import com.jmjwelding.design.dto.DesignImageResponse;
import com.jmjwelding.design.dto.DesignRequest;
import com.jmjwelding.design.dto.DesignResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/designs")
@RequiredArgsConstructor
public class DesignController {

    private final DesignService designService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<DesignResponse>>> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String categorySlug,
            @RequestParam(required = false) String materialCode,
            @RequestParam(required = false) String designStyle,
            @RequestParam(required = false) Boolean completedOnly,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean includeUnpublished,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        int clampedSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                clampedSize,
                Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"))
        );

        return ResponseEntity.ok(ApiResponse.ok(designService.listDesigns(
                categoryId, categorySlug, materialCode, designStyle,
                completedOnly, featured, search, includeUnpublished, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DesignResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(designService.getDesign(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<DesignResponse>> create(@Valid @RequestBody DesignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Design created", designService.createDesign(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<DesignResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody DesignRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Design updated", designService.updateDesign(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        designService.softDeleteDesign(id);
        return ResponseEntity.ok(ApiResponse.ok("Design deleted", null));
    }

    @PostMapping("/{id}/images")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<DesignImageResponse>> addImage(
            @PathVariable Long id,
            @Valid @RequestBody DesignImageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Design image added", designService.addDesignImage(id, request)));
    }

    @PostMapping(value = "/{id}/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<DesignImageResponse>> uploadImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "0") int displayOrder) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Design image uploaded",
                        designService.uploadAndAddDesignImage(id, file, displayOrder)));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> deleteImage(
            @PathVariable Long id,
            @PathVariable Long imageId) {
        designService.deleteDesignImage(id, imageId);
        return ResponseEntity.ok(ApiResponse.ok("Design image deleted", null));
    }
}
