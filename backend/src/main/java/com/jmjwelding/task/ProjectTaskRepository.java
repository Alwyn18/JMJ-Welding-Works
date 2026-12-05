package com.jmjwelding.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ProjectTaskRepository extends JpaRepository<ProjectTask, Long> {
    List<ProjectTask> findAllByOrderByCreatedAtDesc();
    List<ProjectTask> findAllByOrderIdOrderByCreatedAtDesc(Long orderId);
    List<ProjectTask> findAllByAssignedWorkerIdOrderByCreatedAtDesc(Long workerId);
    List<ProjectTask> findAllByAssignedBatchIdOrderByCreatedAtDesc(Long batchId);

    @Query("""
            SELECT DISTINCT t FROM ProjectTask t
            WHERE t.assignedWorker.id = :workerId
               OR (:hasBatches = true AND t.assignedBatch.id IN :batchIds)
            ORDER BY t.createdAt DESC
            """)
    List<ProjectTask> findAllAssignedToWorkerOrBatches(
            @Param("workerId") Long workerId,
            @Param("hasBatches") boolean hasBatches,
            @Param("batchIds") Collection<Long> batchIds);

    @Query("""
            SELECT DISTINCT t.order.id FROM ProjectTask t
            WHERE t.assignedWorker.id = :workerId
               OR (:hasBatches = true AND t.assignedBatch.id IN :batchIds)
            """)
    List<Long> findDistinctOrderIdsAssignedToWorkerOrBatches(
            @Param("workerId") Long workerId,
            @Param("hasBatches") boolean hasBatches,
            @Param("batchIds") Collection<Long> batchIds);

    @Query("""
            SELECT COUNT(t) > 0 FROM ProjectTask t
            WHERE t.order.id = :orderId
              AND (t.assignedWorker.id = :workerId
                   OR (:hasBatches = true AND t.assignedBatch.id IN :batchIds))
            """)
    boolean existsAssignmentForOrder(
            @Param("orderId") Long orderId,
            @Param("workerId") Long workerId,
            @Param("hasBatches") boolean hasBatches,
            @Param("batchIds") Collection<Long> batchIds);

    long countByStatus(TaskStatus status);
    boolean existsByOrderIdAndAssignedWorkerId(Long orderId, Long workerId);
}
