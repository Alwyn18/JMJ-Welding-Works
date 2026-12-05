package com.jmjwelding.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkerBatchRepository extends JpaRepository<WorkerBatch, Long> {
    List<WorkerBatch> findAllByOrderByIdAsc();
    List<WorkerBatch> findAllByActiveTrueOrderByIdAsc();
    boolean existsByBatchCodeIgnoreCase(String batchCode);
    boolean existsByNameIgnoreCase(String name);
}
