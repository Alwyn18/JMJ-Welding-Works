package com.jmjwelding.material;

import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.material.dto.MaterialRequest;
import com.jmjwelding.material.dto.MaterialResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class MaterialService {

    private final MaterialRepository materialRepository;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public List<MaterialResponse> listMaterials(boolean includeInactive) {
        boolean showAll = includeInactive && securityUtil.isOwner();
        List<Material> materials = showAll
                ? materialRepository.findAllByOrderByIdAsc()
                : materialRepository.findAllByActiveTrueOrderByIdAsc();
        return materials.stream().map(MaterialResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public MaterialResponse getMaterial(String idOrCode) {
        Material material = findByIdOrCode(idOrCode);
        if (!material.isActive() && !securityUtil.isOwner()) {
            throw new ResourceNotFoundException("Material not found: " + idOrCode);
        }
        return MaterialResponse.from(material);
    }

    @Transactional
    public MaterialResponse createMaterial(MaterialRequest request) {
        String normalizedCode = normalizeCode(request.getCode());
        if (materialRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new BadRequestException("Material code already exists: " + normalizedCode);
        }

        Material material = Material.builder()
                .code(normalizedCode)
                .name(request.getName().trim())
                .grade(trimToNull(request.getGrade()))
                .description(trimToNull(request.getDescription()))
                .typicalApplications(trimToNull(request.getTypicalApplications()))
                .corrosionNotes(trimToNull(request.getCorrosionNotes()))
                .finishingOptions(request.getFinishingOptions() != null ? request.getFinishingOptions() : List.of())
                .active(request.getActive() == null || request.getActive())
                .build();

        return MaterialResponse.from(materialRepository.save(material));
    }

    @Transactional
    public MaterialResponse updateMaterial(Long id, MaterialRequest request) {
        Material existing = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + id));

        String normalizedCode = normalizeCode(request.getCode());
        if (!existing.getCode().equalsIgnoreCase(normalizedCode)
                && materialRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new BadRequestException("Material code already exists: " + normalizedCode);
        }

        existing.setCode(normalizedCode);
        existing.setName(request.getName().trim());
        existing.setGrade(trimToNull(request.getGrade()));
        existing.setDescription(trimToNull(request.getDescription()));
        existing.setTypicalApplications(trimToNull(request.getTypicalApplications()));
        existing.setCorrosionNotes(trimToNull(request.getCorrosionNotes()));
        if (request.getFinishingOptions() != null) {
            existing.setFinishingOptions(request.getFinishingOptions());
        }
        if (request.getActive() != null) {
            existing.setActive(request.getActive());
        }

        return MaterialResponse.from(materialRepository.save(existing));
    }

    @Transactional
    public void deactivateMaterial(Long id) {
        Material existing = materialRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + id));
        existing.setActive(false);
        materialRepository.save(existing);
    }

    private Material findByIdOrCode(String idOrCode) {
        if (idOrCode != null && idOrCode.chars().allMatch(Character::isDigit)) {
            Long id = Long.parseLong(idOrCode);
            return materialRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + idOrCode));
        }
        return materialRepository.findByCodeIgnoreCase(idOrCode)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found: " + idOrCode));
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
