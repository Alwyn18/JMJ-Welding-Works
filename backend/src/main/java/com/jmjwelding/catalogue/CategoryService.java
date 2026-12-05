package com.jmjwelding.catalogue;

import com.jmjwelding.catalogue.dto.CategoryRequest;
import com.jmjwelding.catalogue.dto.CategoryResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.common.SlugUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final ProductCategoryRepository categoryRepository;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories(boolean includeInactive) {
        boolean showAll = includeInactive && securityUtil.isOwner();
        List<ProductCategory> categories = showAll
                ? categoryRepository.findAllByOrderByDisplayOrderAscIdAsc()
                : categoryRepository.findAllByActiveTrueOrderByDisplayOrderAscIdAsc();
        return categories.stream().map(CategoryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategory(String idOrSlug) {
        ProductCategory category = findByIdOrSlug(idOrSlug);
        if (!category.isActive() && !securityUtil.isOwner()) {
            throw new ResourceNotFoundException("Category not found: " + idOrSlug);
        }
        return CategoryResponse.from(category);
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String cleanName = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new BadRequestException("Category already exists: " + cleanName);
        }

        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? request.getSlug()
                : cleanName;
        String slug = SlugUtil.uniqueSlug(rawSlug, categoryRepository::existsBySlug);

        ProductCategory category = ProductCategory.builder()
                .name(cleanName)
                .nameKn(trimToNull(request.getNameKn()))
                .slug(slug)
                .description(trimToNull(request.getDescription()))
                .iconUrl(trimToNull(request.getIconUrl()))
                .displayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0)
                .active(request.getActive() == null || request.getActive())
                .build();

        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        ProductCategory existing = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));

        String cleanName = request.getName().trim();
        if (!existing.getName().equalsIgnoreCase(cleanName)
                && categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new BadRequestException("Category already exists: " + cleanName);
        }

        if (request.getSlug() != null && !request.getSlug().isBlank()) {
            String candidateSlug = SlugUtil.toSlug(request.getSlug());
            if (!candidateSlug.equals(existing.getSlug()) && categoryRepository.existsBySlug(candidateSlug)) {
                throw new BadRequestException("Category slug already exists: " + candidateSlug);
            }
            existing.setSlug(candidateSlug);
        }

        existing.setName(cleanName);
        existing.setNameKn(trimToNull(request.getNameKn()));
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setIconUrl(trimToNull(request.getIconUrl()));
        if (request.getDisplayOrder() != null) {
            existing.setDisplayOrder(request.getDisplayOrder());
        }
        if (request.getActive() != null) {
            existing.setActive(request.getActive());
        }

        return CategoryResponse.from(categoryRepository.save(existing));
    }

    @Transactional
    public void deactivateCategory(Long id) {
        ProductCategory existing = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
        existing.setActive(false);
        categoryRepository.save(existing);
    }

    private ProductCategory findByIdOrSlug(String idOrSlug) {
        if (idOrSlug != null && idOrSlug.chars().allMatch(Character::isDigit)) {
            Long id = Long.parseLong(idOrSlug);
            return categoryRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + idOrSlug));
        }
        return categoryRepository.findBySlug(idOrSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + idOrSlug));
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
