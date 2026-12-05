package com.jmjwelding.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkerBatchMemberRepository extends JpaRepository<WorkerBatchMember, Long> {
    List<WorkerBatchMember> findAllByWorkerId(Long workerId);
    List<WorkerBatchMember> findAllByBatchId(Long batchId);
    boolean existsByBatchIdAndWorkerId(Long batchId, Long workerId);
    void deleteAllByBatchId(Long batchId);
}
