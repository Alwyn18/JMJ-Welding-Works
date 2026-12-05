package com.jmjwelding.user;

import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.user.dto.BatchMembersRequest;
import com.jmjwelding.user.dto.WorkerBatchRequest;
import com.jmjwelding.user.dto.WorkerBatchResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BatchService {

    private final WorkerBatchRepository batchRepository;
    private final WorkerBatchMemberRepository memberRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final UserRepository userRepository;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public List<WorkerBatchResponse> listAllBatches() {
        Map<Long, WorkerProfile> profiles = loadProfilesByUserId();
        return batchRepository.findAllByOrderByIdAsc().stream()
                .map(b -> WorkerBatchResponse.from(b, profiles))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WorkerBatchResponse> listMyBatches() {
        Long userId = securityUtil.requireCurrentUserId();
        if (securityUtil.isOwner()) {
            return listAllBatches();
        }
        Map<Long, WorkerProfile> profiles = loadProfilesByUserId();
        return memberRepository.findAllByWorkerId(userId).stream()
                .map(WorkerBatchMember::getBatch)
                .filter(WorkerBatch::isActive)
                .distinct()
                .map(b -> WorkerBatchResponse.from(b, profiles))
                .toList();
    }

    @Transactional
    public WorkerBatchResponse createBatch(WorkerBatchRequest request) {
        String code = request.getBatchCode().trim().toUpperCase(Locale.ROOT);
        String name = request.getName().trim();
        if (batchRepository.existsByBatchCodeIgnoreCase(code)) {
            throw new BadRequestException("Batch code already exists: " + code);
        }
        if (batchRepository.existsByNameIgnoreCase(name)) {
            throw new BadRequestException("Batch name already exists: " + name);
        }

        User lead = resolveWorker(request.getLeadWorkerId());
        WorkerBatch batch = WorkerBatch.builder()
                .batchCode(code)
                .name(name)
                .speciality(trimToNull(request.getSpeciality()))
                .leadWorker(lead)
                .active(request.getActive() == null || request.getActive())
                .build();

        WorkerBatch saved = batchRepository.save(batch);
        Set<Long> workerIds = new LinkedHashSet<>();
        if (request.getWorkerIds() != null) {
            workerIds.addAll(request.getWorkerIds());
        }
        if (lead != null) {
            workerIds.add(lead.getId());
        }
        replaceMembers(saved, workerIds);

        return WorkerBatchResponse.from(batchRepository.findById(saved.getId()).orElse(saved), loadProfilesByUserId());
    }

    @Transactional
    public WorkerBatchResponse updateBatch(Long id, WorkerBatchRequest request) {
        WorkerBatch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worker batch not found: " + id));

        String code = request.getBatchCode().trim().toUpperCase(Locale.ROOT);
        String name = request.getName().trim();
        if (!batch.getBatchCode().equalsIgnoreCase(code) && batchRepository.existsByBatchCodeIgnoreCase(code)) {
            throw new BadRequestException("Batch code already exists: " + code);
        }
        if (!batch.getName().equalsIgnoreCase(name) && batchRepository.existsByNameIgnoreCase(name)) {
            throw new BadRequestException("Batch name already exists: " + name);
        }

        User lead = resolveWorker(request.getLeadWorkerId());
        batch.setBatchCode(code);
        batch.setName(name);
        batch.setSpeciality(trimToNull(request.getSpeciality()));
        batch.setLeadWorker(lead);
        if (request.getActive() != null) {
            batch.setActive(request.getActive());
        }

        batchRepository.save(batch);
        if (request.getWorkerIds() != null) {
            Set<Long> workerIds = new LinkedHashSet<>(request.getWorkerIds());
            if (lead != null) {
                workerIds.add(lead.getId());
            }
            replaceMembers(batch, workerIds);
        }
        return WorkerBatchResponse.from(batchRepository.findById(id).orElse(batch), loadProfilesByUserId());
    }

    @Transactional
    public WorkerBatchResponse updateMembers(Long id, BatchMembersRequest request) {
        WorkerBatch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worker batch not found: " + id));
        if (request.getLeadWorkerId() != null) {
            batch.setLeadWorker(resolveWorker(request.getLeadWorkerId()));
            batchRepository.save(batch);
        }
        Set<Long> workerIds = new LinkedHashSet<>(request.getWorkerIds());
        if (batch.getLeadWorker() != null) {
            workerIds.add(batch.getLeadWorker().getId());
        }
        replaceMembers(batch, workerIds);
        return WorkerBatchResponse.from(batchRepository.findById(id).orElse(batch), loadProfilesByUserId());
    }

    private void replaceMembers(WorkerBatch batch, Set<Long> workerIds) {
        batch.getMembers().clear();
        batchRepository.flush();
        for (Long workerId : workerIds) {
            User worker = resolveWorker(workerId);
            if (worker != null) {
                batch.getMembers().add(WorkerBatchMember.builder()
                        .batch(batch)
                        .worker(worker)
                        .build());
            }
        }
        batchRepository.save(batch);
    }

    private User resolveWorker(Long workerUserId) {
        if (workerUserId == null) {
            return null;
        }
        User user = userRepository.findByIdAndDeletedAtIsNull(workerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found: " + workerUserId));
        boolean isWorker = user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_WORKER);
        if (!isWorker) {
            throw new BadRequestException("User " + user.getFullName() + " does not have a WORKER account");
        }
        return user;
    }

    private Map<Long, WorkerProfile> loadProfilesByUserId() {
        return workerProfileRepository.findAllByUserDeletedAtIsNullOrderByIdAsc().stream()
                .collect(Collectors.toMap(p -> p.getUser().getId(), Function.identity(), (a, b) -> a));
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
