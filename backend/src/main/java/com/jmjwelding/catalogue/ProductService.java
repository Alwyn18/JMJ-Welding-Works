package com.jmjwelding.catalogue;

import com.jmjwelding.catalogue.dto.ProductImageRequest;
import com.jmjwelding.catalogue.dto.ProductImageResponse;
import com.jmjwelding.catalogue.dto.ProductRequest;
import com.jmjwelding.catalogue.dto.ProductResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.common.SlugUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.material.Material;
import com.jmjwelding.material.MaterialRepository;
import com.jmjwelding.media.CloudinaryService;
import com.jmjwelding.media.dto.MediaUploadResponse;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductCategoryRepository categoryRepository;
    private final MaterialRepository materialRepository;
    private final ProductImageRepository productImageRepository;
    private final CloudinaryService cloudinaryService;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> listProducts(
            Long categoryId,
            String categorySlug,
            String materialCode,
            Boolean featured,
            String search,
            boolean includeHidden,
            Pageable pageable) {

        boolean showHidden = includeHidden && securityUtil.isOwner();

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (!showHidden) {
                predicates.add(cb.isTrue(root.get("visible")));
                predicates.add(cb.isTrue(root.get("category").get("active")));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (categorySlug != null && !categorySlug.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category").get("slug")),
                        categorySlug.trim().toLowerCase(Locale.ROOT)));
            }
            if (materialCode != null && !materialCode.isBlank()) {
                query.distinct(true);
                Join<Product, Material> materialJoin = root.join("materials", JoinType.INNER);
                predicates.add(cb.equal(cb.lower(materialJoin.get("code")),
                        materialCode.trim().toLowerCase(Locale.ROOT)));
            }
            if (featured != null) {
                predicates.add(cb.equal(root.get("featured"), featured));
            }
            if (search != null && !search.isBlank()) {
                query.distinct(true);
                Join<Product, Material> searchMatJoin = root.join("materials", JoinType.LEFT);
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("nameKn"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(searchMatJoin.get("code"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(searchMatJoin.get("name"), "")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Product> page = productRepository.findAll(spec, pageable);
        return PageResponse.from(page, ProductResponse::from);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(String idOrSlug) {
        Product product = findByIdOrSlug(idOrSlug);
        if (!securityUtil.isOwner() && (!product.isVisible() || !product.getCategory().isActive())) {
            throw new ResourceNotFoundException("Product not found: " + idOrSlug);
        }
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        ProductCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));

        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? request.getSlug()
                : request.getName();
        String slug = SlugUtil.uniqueSlug(rawSlug, productRepository::existsBySlug);
        Long userId = securityUtil.getCurrentUserId().orElse(null);

        Product product = Product.builder()
                .category(category)
                .name(request.getName().trim())
                .nameKn(trimToNull(request.getNameKn()))
                .slug(slug)
                .description(trimToNull(request.getDescription()))
                .dimensionGuidance(trimToNull(request.getDimensionGuidance()))
                .customizationOptions(request.getCustomizationOptions() != null ? request.getCustomizationOptions() : Map.of())
                .finishingOptions(request.getFinishingOptions() != null ? request.getFinishingOptions() : List.of())
                .featured(Boolean.TRUE.equals(request.getFeatured()))
                .visible(request.getVisible() == null || request.getVisible())
                .materials(resolveMaterials(request.getMaterialIds(), request.getMaterialCodes()))
                .createdBy(userId)
                .updatedBy(userId)
                .build();

        if (request.getImages() != null && !request.getImages().isEmpty()) {
            applyImages(product, request.getImages());
        }

        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product existing = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));

        ProductCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));

        if (request.getSlug() != null && !request.getSlug().isBlank()) {
            String candidateSlug = SlugUtil.toSlug(request.getSlug());
            if (!candidateSlug.equals(existing.getSlug()) && productRepository.existsBySlug(candidateSlug)) {
                throw new BadRequestException("Product slug already exists: " + candidateSlug);
            }
            existing.setSlug(candidateSlug);
        }

        existing.setCategory(category);
        existing.setName(request.getName().trim());
        existing.setNameKn(trimToNull(request.getNameKn()));
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setDimensionGuidance(trimToNull(request.getDimensionGuidance()));
        if (request.getCustomizationOptions() != null) {
            existing.setCustomizationOptions(request.getCustomizationOptions());
        }
        if (request.getFinishingOptions() != null) {
            existing.setFinishingOptions(request.getFinishingOptions());
        }
        if (request.getFeatured() != null) {
            existing.setFeatured(request.getFeatured());
        }
        if (request.getVisible() != null) {
            existing.setVisible(request.getVisible());
        }
        if ((request.getMaterialIds() != null && !request.getMaterialIds().isEmpty())
                || (request.getMaterialCodes() != null && !request.getMaterialCodes().isEmpty())) {
            existing.setMaterials(resolveMaterials(request.getMaterialIds(), request.getMaterialCodes()));
        } else if (request.getMaterialIds() != null || request.getMaterialCodes() != null) {
            existing.setMaterials(new LinkedHashSet<>());
        }
        if (request.getImages() != null) {
            existing.getImages().clear();
            applyImages(existing, request.getImages());
        }
        existing.setUpdatedBy(securityUtil.getCurrentUserId().orElse(existing.getUpdatedBy()));

        return ProductResponse.from(productRepository.save(existing));
    }

    @Transactional
    public void softDeleteProduct(Long id) {
        Product existing = productRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        existing.setDeletedAt(Instant.now());
        existing.setVisible(false);
        existing.setUpdatedBy(securityUtil.getCurrentUserId().orElse(existing.getUpdatedBy()));
        productRepository.save(existing);
    }

    @Transactional
    public ProductImageResponse addProductImage(Long productId, ProductImageRequest request) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        boolean makePrimary = request.isPrimary() || product.getImages().isEmpty();
        if (makePrimary) {
            product.getImages().forEach(img -> img.setPrimary(false));
        }

        ProductImage image = ProductImage.builder()
                .product(product)
                .imageUrl(request.getImageUrl().trim())
                .publicId(trimToNull(request.getPublicId()))
                .caption(trimToNull(request.getCaption()))
                .primary(makePrimary)
                .displayOrder(request.getDisplayOrder())
                .build();

        product.getImages().add(image);
        Product saved = productRepository.save(product);
        ProductImage persisted = saved.getImages().get(saved.getImages().size() - 1);
        return ProductImageResponse.from(persisted);
    }

    @Transactional
    public ProductImageResponse uploadAndAddProductImage(
            Long productId,
            MultipartFile file,
            String caption,
            boolean primary,
            int displayOrder) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        MediaUploadResponse uploaded = cloudinaryService.uploadImage(file, "products", true);

        ProductImageRequest req = new ProductImageRequest();
        req.setImageUrl(uploaded.getUrl());
        req.setPublicId(uploaded.getPublicId());
        req.setCaption(caption);
        req.setPrimary(primary || product.getImages().isEmpty());
        req.setDisplayOrder(displayOrder);
        return addProductImage(productId, req);
    }

    @Transactional
    public void deleteProductImage(Long productId, Long imageId) {
        ProductImage image = productImageRepository.findByIdAndProductId(imageId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product image not found: " + imageId));

        String publicId = image.getPublicId();
        boolean wasPrimary = image.isPrimary();
        Product product = image.getProduct();
        product.getImages().remove(image);
        productImageRepository.delete(image);

        if (wasPrimary && !product.getImages().isEmpty()) {
            product.getImages().get(0).setPrimary(true);
            productRepository.save(product);
        }

        cloudinaryService.deleteAssetQuietly(publicId);
    }

    @Transactional
    public ProductResponse setPrimaryImage(Long productId, Long imageId) {
        Product product = productRepository.findByIdAndDeletedAtIsNull(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        boolean found = false;
        for (ProductImage img : product.getImages()) {
            if (img.getId().equals(imageId)) {
                img.setPrimary(true);
                found = true;
            } else {
                img.setPrimary(false);
            }
        }
        if (!found) {
            throw new ResourceNotFoundException("Product image not found: " + imageId);
        }
        return ProductResponse.from(productRepository.save(product));
    }

    private Product findByIdOrSlug(String idOrSlug) {
        if (idOrSlug != null && idOrSlug.chars().allMatch(Character::isDigit)) {
            Long id = Long.parseLong(idOrSlug);
            return productRepository.findByIdAndDeletedAtIsNull(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + idOrSlug));
        }
        return productRepository.findBySlugAndDeletedAtIsNull(idOrSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + idOrSlug));
    }

    private Set<Material> resolveMaterials(List<Long> materialIds, List<String> materialCodes) {
        Set<Material> resolved = new LinkedHashSet<>();
        if (materialIds != null) {
            for (Long materialId : materialIds) {
                if (materialId != null) {
                    Material material = materialRepository.findById(materialId)
                            .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + materialId));
                    resolved.add(material);
                }
            }
        }
        if (materialCodes != null) {
            for (String code : materialCodes) {
                if (code != null && !code.isBlank()) {
                    Material material = materialRepository.findByCodeIgnoreCase(code.trim())
                            .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + code));
                    resolved.add(material);
                }
            }
        }
        return resolved;
    }

    private void applyImages(Product product, List<ProductImageRequest> imageRequests) {
        boolean hasPrimary = imageRequests.stream().anyMatch(ProductImageRequest::isPrimary);
        for (int i = 0; i < imageRequests.size(); i++) {
            ProductImageRequest imgReq = imageRequests.get(i);
            boolean isPrimary = imgReq.isPrimary() || (!hasPrimary && i == 0);
            ProductImage image = ProductImage.builder()
                    .product(product)
                    .imageUrl(imgReq.getImageUrl().trim())
                    .publicId(trimToNull(imgReq.getPublicId()))
                    .caption(trimToNull(imgReq.getCaption()))
                    .primary(isPrimary)
                    .displayOrder(imgReq.getDisplayOrder())
                    .build();
            product.getImages().add(image);
        }
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
