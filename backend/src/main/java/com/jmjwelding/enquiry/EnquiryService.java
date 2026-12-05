package com.jmjwelding.enquiry;

import com.jmjwelding.catalogue.Product;
import com.jmjwelding.catalogue.ProductCategory;
import com.jmjwelding.catalogue.ProductCategoryRepository;
import com.jmjwelding.catalogue.ProductRepository;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.design.Design;
import com.jmjwelding.design.DesignRepository;
import com.jmjwelding.enquiry.dto.*;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.material.Material;
import com.jmjwelding.material.MaterialRepository;
import com.jmjwelding.media.CloudinaryService;
import com.jmjwelding.media.dto.MediaUploadResponse;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.user.Address;
import com.jmjwelding.user.AddressRepository;
import com.jmjwelding.user.User;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Year;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EnquiryService {

    private final EnquiryRepository enquiryRepository;
    private final EnquiryAttachmentRepository attachmentRepository;
    private final ProductRepository productRepository;
    private final DesignRepository designRepository;
    private final ProductCategoryRepository categoryRepository;
    private final MaterialRepository materialRepository;
    private final AddressRepository addressRepository;
    private final CloudinaryService cloudinaryService;
    private final NotificationService notificationService;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public PageResponse<EnquiryResponse> listEnquiries(
            EnquiryStatus status,
            String search,
            Pageable pageable) {

        boolean owner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        Specification<Enquiry> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (!owner) {
                predicates.add(cb.equal(root.get("customer").get("id"), currentUserId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("enquiryNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("customer").get("fullName")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Enquiry> page = enquiryRepository.findAll(spec, pageable);
        return PageResponse.from(page, e -> EnquiryResponse.from(e, owner));
    }

    @Transactional(readOnly = true)
    public EnquiryResponse getEnquiry(Long id) {
        Enquiry enquiry = findOwnedOrOwner(id);
        return EnquiryResponse.from(enquiry, securityUtil.isOwner());
    }

    @Transactional
    public EnquiryResponse createEnquiry(EnquiryRequest request) {
        User customer = securityUtil.requireCurrentUser();
        boolean isOwner = securityUtil.isOwner();

        Product product = resolveProduct(request.getProductId());
        Design design = resolveDesign(request.getReferenceDesignId());
        ProductCategory category = resolveCategory(request.getCategoryId(), product, design);
        Material material = resolveMaterial(request.getMaterialId(), request.getMaterialCode());
        Address siteAddress = resolveAddress(request.getSiteAddressId(), customer.getId(), isOwner);

        String addressText = trimToNull(request.getSiteAddressText());
        if (addressText == null && siteAddress != null) {
            addressText = formatAddress(siteAddress);
        }

        EnquiryStatus initialStatus = Boolean.TRUE.equals(request.getSubmitAsDraft())
                ? EnquiryStatus.DRAFT
                : EnquiryStatus.NEW;

        Enquiry enquiry = Enquiry.builder()
                .enquiryNumber(generateEnquiryNumber())
                .customer(customer)
                .product(product)
                .referenceDesign(design)
                .category(category)
                .material(material)
                .title(request.getTitle().trim())
                .dimensions(request.getDimensions() != null ? request.getDimensions() : Map.of())
                .quantity(request.getQuantity() != null ? request.getQuantity() : 1)
                .finishingPreference(trimToNull(request.getFinishingPreference()))
                .installationRequired(request.getInstallationRequired() == null || request.getInstallationRequired())
                .siteMeasurementRequired(Boolean.TRUE.equals(request.getSiteMeasurementRequired()))
                .siteAddress(siteAddress)
                .siteAddressText(addressText)
                .preferredContactTime(trimToNull(request.getPreferredContactTime()))
                .customerNotes(trimToNull(request.getCustomerNotes()))
                .status(initialStatus)
                .build();

        if (request.getAttachments() != null) {
            for (EnquiryAttachmentRequest attReq : request.getAttachments()) {
                enquiry.getAttachments().add(EnquiryAttachment.builder()
                        .enquiry(enquiry)
                        .fileUrl(attReq.getFileUrl().trim())
                        .publicId(trimToNull(attReq.getPublicId()))
                        .fileType(normalizeFileType(attReq.getFileType()))
                        .uploadedBy(customer.getId())
                        .build());
            }
        }

        Enquiry saved = enquiryRepository.save(enquiry);
        if (saved.getStatus() == EnquiryStatus.NEW) {
            notificationService.notifyOwners(
                    "New Fabrication Enquiry " + saved.getEnquiryNumber(),
                    customer.getFullName() + " submitted: " + saved.getTitle(),
                    "ENQUIRY",
                    saved.getId()
            );
        }

        return EnquiryResponse.from(saved, isOwner);
    }

    @Transactional
    public EnquiryResponse updateEnquiry(Long id, EnquiryRequest request) {
        Enquiry enquiry = findOwnedOrOwner(id);
        boolean isOwner = securityUtil.isOwner();

        if (!isOwner && enquiry.getStatus() != EnquiryStatus.DRAFT && enquiry.getStatus() != EnquiryStatus.NEW) {
            throw new BadRequestException("Enquiry can only be edited while in DRAFT or NEW status");
        }

        Product product = resolveProduct(request.getProductId());
        Design design = resolveDesign(request.getReferenceDesignId());
        ProductCategory category = resolveCategory(request.getCategoryId(), product, design);
        Material material = resolveMaterial(request.getMaterialId(), request.getMaterialCode());
        Address siteAddress = resolveAddress(request.getSiteAddressId(), enquiry.getCustomer().getId(), isOwner);

        enquiry.setProduct(product);
        enquiry.setReferenceDesign(design);
        enquiry.setCategory(category);
        enquiry.setMaterial(material);
        enquiry.setTitle(request.getTitle().trim());
        if (request.getDimensions() != null) {
            enquiry.setDimensions(request.getDimensions());
        }
        if (request.getQuantity() != null) {
            enquiry.setQuantity(request.getQuantity());
        }
        enquiry.setFinishingPreference(trimToNull(request.getFinishingPreference()));
        if (request.getInstallationRequired() != null) {
            enquiry.setInstallationRequired(request.getInstallationRequired());
        }
        if (request.getSiteMeasurementRequired() != null) {
            enquiry.setSiteMeasurementRequired(request.getSiteMeasurementRequired());
        }
        enquiry.setSiteAddress(siteAddress);
        String addressText = trimToNull(request.getSiteAddressText());
        enquiry.setSiteAddressText(addressText != null ? addressText : (siteAddress != null ? formatAddress(siteAddress) : null));
        enquiry.setPreferredContactTime(trimToNull(request.getPreferredContactTime()));
        enquiry.setCustomerNotes(trimToNull(request.getCustomerNotes()));

        boolean submittedFromDraft = enquiry.getStatus() == EnquiryStatus.DRAFT
                && Boolean.FALSE.equals(request.getSubmitAsDraft());
        if (submittedFromDraft) {
            enquiry.setStatus(EnquiryStatus.NEW);
        }

        Enquiry saved = enquiryRepository.save(enquiry);
        if (submittedFromDraft) {
            notificationService.notifyOwners(
                    "New Fabrication Enquiry " + saved.getEnquiryNumber(),
                    saved.getCustomer().getFullName() + " submitted: " + saved.getTitle(),
                    "ENQUIRY",
                    saved.getId()
            );
        }

        return EnquiryResponse.from(saved, isOwner);
    }

    @Transactional
    public EnquiryResponse updateEnquiryStatus(Long id, EnquiryStatusUpdateRequest request) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found: " + id));

        enquiry.setStatus(request.getStatus());
        if (request.getInternalOwnerNotes() != null) {
            enquiry.setInternalOwnerNotes(trimToNull(request.getInternalOwnerNotes()));
        }

        Enquiry saved = enquiryRepository.save(enquiry);
        notificationService.notifyUser(
                saved.getCustomer(),
                "Enquiry " + saved.getEnquiryNumber() + " Updated",
                "Your enquiry status is now " + saved.getStatus().name().replace('_', ' '),
                "ENQUIRY",
                saved.getId()
        );
        return EnquiryResponse.from(saved, true);
    }

    @Transactional
    public EnquiryAttachmentResponse addAttachment(Long enquiryId, EnquiryAttachmentRequest request) {
        Enquiry enquiry = findOwnedOrOwner(enquiryId);
        Long userId = securityUtil.requireCurrentUserId();

        EnquiryAttachment attachment = EnquiryAttachment.builder()
                .enquiry(enquiry)
                .fileUrl(request.getFileUrl().trim())
                .publicId(trimToNull(request.getPublicId()))
                .fileType(normalizeFileType(request.getFileType()))
                .uploadedBy(userId)
                .build();

        enquiry.getAttachments().add(attachment);
        Enquiry saved = enquiryRepository.save(enquiry);
        return EnquiryAttachmentResponse.from(saved.getAttachments().get(saved.getAttachments().size() - 1));
    }

    @Transactional
    public EnquiryAttachmentResponse uploadAndAddAttachment(Long enquiryId, MultipartFile file, String fileType) {
        findOwnedOrOwner(enquiryId);
        MediaUploadResponse uploaded = cloudinaryService.uploadImage(file, "enquiries", securityUtil.isOwner());
        EnquiryAttachmentRequest req = new EnquiryAttachmentRequest();
        req.setFileUrl(uploaded.getUrl());
        req.setPublicId(uploaded.getPublicId());
        req.setFileType(fileType);
        return addAttachment(enquiryId, req);
    }

    @Transactional
    public void deleteAttachment(Long enquiryId, Long attachmentId) {
        Enquiry enquiry = findOwnedOrOwner(enquiryId);
        EnquiryAttachment attachment = attachmentRepository.findByIdAndEnquiryId(attachmentId, enquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry attachment not found: " + attachmentId));
        String publicId = attachment.getPublicId();
        enquiry.getAttachments().remove(attachment);
        attachmentRepository.delete(attachment);
        cloudinaryService.deleteAssetQuietly(publicId);
    }

    private Enquiry findOwnedOrOwner(Long id) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found: " + id));
        if (!securityUtil.isOwner() && !enquiry.getCustomer().getId().equals(securityUtil.requireCurrentUserId())) {
            throw new AccessDeniedException("You do not have permission to access this enquiry");
        }
        return enquiry;
    }

    private String generateEnquiryNumber() {
        int year = Year.now().getValue();
        long seq = enquiryRepository.count() + 1;
        String candidate = String.format("JMJ-ENQ-%d-%04d", year, seq);
        while (enquiryRepository.existsByEnquiryNumber(candidate)) {
            seq++;
            candidate = String.format("JMJ-ENQ-%d-%04d", year, seq);
        }
        return candidate;
    }

    private Product resolveProduct(Long productId) {
        if (productId == null) {
            return null;
        }
        return productRepository.findByIdAndDeletedAtIsNull(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));
    }

    private Design resolveDesign(Long designId) {
        if (designId == null) {
            return null;
        }
        return designRepository.findByIdAndDeletedAtIsNull(designId)
                .orElseThrow(() -> new ResourceNotFoundException("Design not found: " + designId));
    }

    private ProductCategory resolveCategory(Long categoryId, Product product, Design design) {
        if (categoryId != null) {
            return categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        }
        if (product != null) {
            return product.getCategory();
        }
        if (design != null) {
            return design.getCategory();
        }
        return null;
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

    private Address resolveAddress(Long addressId, Long customerId, boolean isOwner) {
        if (addressId == null) {
            return null;
        }
        if (isOwner) {
            return addressRepository.findById(addressId)
                    .orElseThrow(() -> new ResourceNotFoundException("Address not found: " + addressId));
        }
        return addressRepository.findByIdAndUserIdAndDeletedAtIsNull(addressId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found: " + addressId));
    }

    private String formatAddress(Address a) {
        StringBuilder sb = new StringBuilder(a.getAddressLine1());
        if (a.getAddressLine2() != null) sb.append(", ").append(a.getAddressLine2());
        if (a.getLandmark() != null) sb.append(" (").append(a.getLandmark()).append(")");
        sb.append(", ").append(a.getCity()).append(", ").append(a.getDistrict());
        if (a.getPinCode() != null) sb.append(" - ").append(a.getPinCode());
        return sb.toString();
    }

    private String normalizeFileType(String raw) {
        if (raw == null || raw.isBlank()) {
            return "IMAGE";
        }
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if (!upper.equals("IMAGE") && !upper.equals("DRAWING") && !upper.equals("VIDEO")) {
            throw new BadRequestException("fileType must be IMAGE, DRAWING, or VIDEO");
        }
        return upper;
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
