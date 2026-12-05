package com.jmjwelding.catalogue;

import com.jmjwelding.catalogue.dto.ProductImageRequest;
import com.jmjwelding.catalogue.dto.ProductImageResponse;
import com.jmjwelding.catalogue.dto.ProductRequest;
import com.jmjwelding.catalogue.dto.ProductResponse;
import com.jmjwelding.common.ApiResponse;
import com.jmjwelding.common.PageResponse;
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
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ProductResponse>>> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String categorySlug,
            @RequestParam(required = false) String materialCode,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean includeHidden,
            @RequestParam(required = false) String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        int clampedSize = Math.min(Math.max(size, 1), 200);
        Sort sort = switch (sortBy == null ? "" : sortBy.toLowerCase()) {
            case "name_asc" -> Sort.by(Sort.Order.asc("name"));
            case "name_desc" -> Sort.by(Sort.Order.desc("name"));
            case "newest" -> Sort.by(Sort.Order.desc("createdAt"));
            default -> Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));
        };
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                clampedSize,
                sort
        );

        return ResponseEntity.ok(ApiResponse.ok(productService.listProducts(
                categoryId, categorySlug, materialCode, featured, search, includeHidden, pageable)));
    }

    @GetMapping("/{idOrSlug}")
    public ResponseEntity<ApiResponse<ProductResponse>> get(@PathVariable String idOrSlug) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProduct(idOrSlug)));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProductResponse>> create(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product created", productService.createProduct(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProductResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Product updated", productService.updateProduct(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        productService.softDeleteProduct(id);
        return ResponseEntity.ok(ApiResponse.ok("Product deleted", null));
    }

    @PostMapping("/{id}/images")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProductImageResponse>> addImage(
            @PathVariable Long id,
            @Valid @RequestBody ProductImageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product image added", productService.addProductImage(id, request)));
    }

    @PostMapping(value = "/{id}/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProductImageResponse>> uploadImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) String caption,
            @RequestParam(defaultValue = "false") boolean primary,
            @RequestParam(defaultValue = "0") int displayOrder) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product image uploaded",
                        productService.uploadAndAddProductImage(id, file, caption, primary, displayOrder)));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<Void>> deleteImage(
            @PathVariable Long id,
            @PathVariable Long imageId) {
        productService.deleteProductImage(id, imageId);
        return ResponseEntity.ok(ApiResponse.ok("Product image deleted", null));
    }

    @PatchMapping("/{id}/images/{imageId}/primary")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ApiResponse<ProductResponse>> setPrimaryImage(
            @PathVariable Long id,
            @PathVariable Long imageId) {
        return ResponseEntity.ok(ApiResponse.ok("Primary image updated",
                productService.setPrimaryImage(id, imageId)));
    }
}
