package com.jmjwelding.design;

import com.jmjwelding.catalogue.ProductCategory;
import com.jmjwelding.catalogue.ProductCategoryRepository;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.design.dto.DesignImageRequest;
import com.jmjwelding.design.dto.DesignImageResponse;
import com.jmjwelding.design.dto.DesignRequest;
import com.jmjwelding.design.dto.DesignResponse;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.material.Material;
import com.jmjwelding.material.MaterialRepository;
import com.jmjwelding.media.CloudinaryService;
import com.jmjwelding.media.dto.MediaUploadResponse;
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
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class DesignService {

    private final DesignRepository designRepository;
    private final DesignImageRepository designImageRepository;
    private final ProductCategoryRepository categoryRepository;
    private final MaterialRepository materialRepository;
    private final CloudinaryService cloudinaryService;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public PageResponse<DesignResponse> listDesigns(
            Long categoryId,
            String categorySlug,
            String materialCode,
            String designStyle,
            Boolean completedOnly,
            Boolean featured,
            String search,
            boolean includeUnpublished,
            Pageable pageable) {

        boolean showUnpublished = includeUnpublished && securityUtil.isOwner();

        Specification<Design> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (!showUnpublished) {
                predicates.add(cb.isTrue(root.get("published")));
                predicates.add(cb.isTrue(root.get("category").get("active")));
                predicates.add(cb.or(
                        cb.isFalse(root.get("completedProject")),
                        cb.isTrue(root.get("customerConsent"))
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (categorySlug != null && !categorySlug.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category").get("slug")),
                        categorySlug.trim().toLowerCase(Locale.ROOT)));
            }
            if (materialCode != null && !materialCode.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("material").get("code")),
                        materialCode.trim().toLowerCase(Locale.ROOT)));
            }
            if (designStyle != null && !designStyle.isBlank()) {
                predicates.add(cb.equal(cb.lower(cb.coalesce(root.get("designStyle"), "")),
                        designStyle.trim().toLowerCase(Locale.ROOT)));
            }
            if (Boolean.TRUE.equals(completedOnly)) {
                predicates.add(cb.isTrue(root.get("completedProject")));
            }
            if (featured != null) {
                predicates.add(cb.equal(root.get("featured"), featured));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("locationArea"), "")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Design> page = designRepository.findAll(spec, pageable);
        return PageResponse.from(page, DesignResponse::from);
    }

    @Transactional(readOnly = true)
    public DesignResponse getDesign(Long id) {
        Design design = designRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + id));
        if (!securityUtil.isOwner()) {
            boolean consentOk = !design.isCompletedProject() || design.isCustomerConsent();
            if (!design.isPublished() || !design.getCategory().isActive() || !consentOk) {
                throw new ResourceNotFoundException("Design not found: " + id);
            }
        }
        return DesignResponse.from(design);
    }

    @Transactional
    public DesignResponse createDesign(DesignRequest request) {
        ProductCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));
        Material material = resolveMaterial(request.getMaterialId(), request.getMaterialCode());

        Design design = Design.builder()
                .category(category)
                .material(material)
                .title(request.getTitle().trim())
                .description(trimToNull(request.getDescription()))
                .designStyle(trimToNull(request.getDesignStyle()))
                .approximateSize(trimToNull(request.getApproximateSize()))
                .locationArea(trimToNull(request.getLocationArea()))
                .completionDate(request.getCompletionDate())
                .completedProject(Boolean.TRUE.equals(request.getCompletedProject()))
                .customerConsent(Boolean.TRUE.equals(request.getCustomerConsent()))
                .featured(Boolean.TRUE.equals(request.getFeatured()))
                .published(request.getPublished() == null || request.getPublished())
                .createdBy(securityUtil.getCurrentUserId().orElse(null))
                .build();

        if (request.getImages() != null && !request.getImages().isEmpty()) {
            applyImages(design, request.getImages());
        }

        return DesignResponse.from(designRepository.save(design));
    }

    @Transactional
    public DesignResponse updateDesign(Long id, DesignRequest request) {
        Design existing = designRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + id));

        ProductCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));

        existing.setCategory(category);
        existing.setMaterial(resolveMaterial(request.getMaterialId(), request.getMaterialCode()));
        existing.setTitle(request.getTitle().trim());
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setDesignStyle(trimToNull(request.getDesignStyle()));
        existing.setApproximateSize(trimToNull(request.getApproximateSize()));
        existing.setLocationArea(trimToNull(request.getLocationArea()));
        existing.setCompletionDate(request.getCompletionDate());
        if (request.getCompletedProject() != null) {
            existing.setCompletedProject(request.getCompletedProject());
        }
        if (request.getCustomerConsent() != null) {
            existing.setCustomerConsent(request.getCustomerConsent());
        }
        if (request.getFeatured() != null) {
            existing.setFeatured(request.getFeatured());
        }
        if (request.getPublished() != null) {
            existing.setPublished(request.getPublished());
        }
        if (request.getImages() != null) {
            existing.getImages().clear();
            applyImages(existing, request.getImages());
        }

        return DesignResponse.from(designRepository.save(existing));
    }

    @Transactional
    public void softDeleteDesign(Long id) {
        Design existing = designRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + id));
        existing.setDeletedAt(Instant.now());
        existing.setPublished(false);
        designRepository.save(existing);
    }

    @Transactional
    public DesignImageResponse addDesignImage(Long designId, DesignImageRequest request) {
        Design design = designRepository.findByIdAndDeletedAtIsNull(designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + designId));

        DesignImage image = DesignImage.builder()
                .design(design)
                .imageUrl(request.getImageUrl().trim())
                .publicId(trimToNull(request.getPublicId()))
                .displayOrder(request.getDisplayOrder())
                .build();

        design.getImages().add(image);
        Design saved = designRepository.save(design);
        DesignImage persisted = saved.getImages().get(saved.getImages().size() - 1);
        return DesignImageResponse.from(persisted);
    }

    @Transactional
    public DesignImageResponse uploadAndAddDesignImage(Long designId, MultipartFile file, int displayOrder) {
        designRepository.findByIdAndDeletedAtIsNull(designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + designId));

        MediaUploadResponse uploaded = cloudinaryService.uploadImage(file, "designs", true);

        DesignImageRequest req = new DesignImageRequest();
        req.setImageUrl(uploaded.getUrl());
        req.setPublicId(uploaded.getPublicId());
        req.setDisplayOrder(displayOrder);
        return addDesignImage(designId, req);
    }

    @Transactional
    public void deleteDesignImage(Long designId, Long imageId) {
        DesignImage image = designImageRepository.findByIdAndDesignId(imageId, designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design image not found: " + imageId));
        String publicId = image.getPublicId();
        image.getDesign().getImages().remove(image);
        designImageRepository.delete(image);
        cloudinaryService.deleteAssetQuietly(publicId);
    }

    private Material resolveMaterial(Long materialId, String materialCode) {
        if (materialId != null) {
            return materialRepository.findById(materialId)
                    .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + materialId));
        }
        if (materialCode != null && !materialCode.isBlank()) {
            return materialRepository.findByCodeIgnoreCase(materialCode.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + materialCode));
        }
        return null;
    }

    private void applyImages(Design design, List<DesignImageRequest> imageRequests) {
        for (DesignImageRequest imgReq : imageRequests) {
            DesignImage image = DesignImage.builder()
                    .design(design)
                    .imageUrl(imgReq.getImageUrl().trim())
                    .publicId(trimToNull(imgReq.getPublicId()))
                    .displayOrder(imgReq.getDisplayOrder())
                    .build();
            design.getImages().add(image);
        }
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
