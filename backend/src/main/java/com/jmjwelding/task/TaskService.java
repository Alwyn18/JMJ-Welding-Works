package com.jmjwelding.task;

import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.media.CloudinaryService;
import com.jmjwelding.media.dto.MediaUploadResponse;
import com.jmjwelding.notification.NotificationService;
import com.jmjwelding.order.Order;
import com.jmjwelding.order.OrderRepository;
import com.jmjwelding.task.dto.*;
import com.jmjwelding.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final ProjectTaskRepository taskRepository;
    private final ProjectUpdateRepository updateRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final WorkerBatchRepository batchRepository;
    private final WorkerBatchMemberRepository batchMemberRepository;
    private final CloudinaryService cloudinaryService;
    private final NotificationService notificationService;
    private final SecurityUtil securityUtil;

    @Transactional(readOnly = true)
    public List<ProjectTaskResponse> listTasks(Long orderId, Long workerId, Long batchId, TaskStatus status) {
        boolean isOwner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        List<ProjectTask> tasks;
        if (isOwner) {
            if (orderId != null) {
                tasks = taskRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId);
            } else if (batchId != null) {
                tasks = taskRepository.findAllByAssignedBatchIdOrderByCreatedAtDesc(batchId);
            } else if (workerId != null) {
                tasks = taskRepository.findAllByAssignedWorkerIdOrderByCreatedAtDesc(workerId);
            } else {
                tasks = taskRepository.findAllByOrderByCreatedAtDesc();
            }
        } else if (securityUtil.isWorker()) {
            List<Long> workerBatchIds = getWorkerBatchIds(currentUserId);
            tasks = taskRepository.findAllAssignedToWorkerOrBatches(
                    currentUserId, !workerBatchIds.isEmpty(), workerBatchIds);
        } else {
            throw new AccessDeniedException("Customers cannot view internal worker tasks");
        }

        boolean redactPricing = !isOwner;
        return tasks.stream()
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> orderId == null || t.getOrder().getId().equals(orderId))
                .filter(t -> batchId == null || (t.getAssignedBatch() != null && t.getAssignedBatch().getId().equals(batchId)))
                .map(t -> ProjectTaskResponse.from(t, redactPricing))
                .toList();
    }

    @Transactional
    public ProjectTaskResponse createTask(ProjectTaskRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.getOrderId()));

        if (request.getAssignedWorkerId() == null && request.getAssignedBatchId() == null) {
            throw new BadRequestException("Select a worker batch or individual worker for the task");
        }

        User worker = null;
        if (request.getAssignedWorkerId() != null) {
            worker = userRepository.findByIdAndDeletedAtIsNull(request.getAssignedWorkerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Worker not found: " + request.getAssignedWorkerId()));
            boolean hasWorkerRole = worker.getRoles().stream()
                    .anyMatch(r -> r.getName() == RoleName.ROLE_WORKER);
            if (!hasWorkerRole) {
                throw new BadRequestException("Selected user is not a worker");
            }
        }

        WorkerBatch batch = null;
        if (request.getAssignedBatchId() != null) {
            batch = batchRepository.findById(request.getAssignedBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Worker batch not found: " + request.getAssignedBatchId()));
        }

        ProjectTask task = ProjectTask.builder()
                .order(order)
                .assignedWorker(worker)
                .assignedBatch(batch)
                .title(request.getTitle().trim())
                .ownerInstructions(trimToNull(request.getOwnerInstructions()))
                .status(TaskStatus.ASSIGNED)
                .dueDate(request.getDueDate())
                .createdBy(securityUtil.requireCurrentUserId())
                .build();

        ProjectTask saved = taskRepository.save(task);
        String body = "Order " + order.getOrderNumber()
                + (saved.getDueDate() != null ? " (Due " + saved.getDueDate() + ")" : "");
        if (batch != null) {
            for (WorkerBatchMember member : batchMemberRepository.findAllByBatchId(batch.getId())) {
                if (member.getWorker().getDeletedAt() == null) {
                    notificationService.notifyUser(
                            member.getWorker(),
                            "Batch Work Assigned (" + batch.getBatchCode() + "): " + saved.getTitle(),
                            body,
                            "TASK",
                            saved.getId()
                    );
                }
            }
        } else if (worker != null) {
            notificationService.notifyUser(
                    worker,
                    "New Task Assigned: " + saved.getTitle(),
                    body,
                    "TASK",
                    saved.getId()
            );
        }
        return ProjectTaskResponse.from(saved);
    }

    @Transactional
    public ProjectTaskResponse updateTaskStatus(Long taskId, TaskStatusUpdateRequest request) {
        ProjectTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + taskId));

        boolean isOwner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        if (!isOwner) {
            boolean directMatch = task.getAssignedWorker() != null && task.getAssignedWorker().getId().equals(currentUserId);
            boolean batchMatch = task.getAssignedBatch() != null
                    && batchMemberRepository.existsByBatchIdAndWorkerId(task.getAssignedBatch().getId(), currentUserId);
            if (!directMatch && !batchMatch) {
                throw new AccessDeniedException("You are not assigned to this task");
            }
            if (request.getStatus() == TaskStatus.APPROVED) {
                throw new AccessDeniedException("Only the workshop owner can approve completed tasks");
            }
        }

        task.setStatus(request.getStatus());
        if (request.getStatus() == TaskStatus.IN_PROGRESS && task.getStartedAt() == null) {
            task.setStartedAt(Instant.now());
        }
        if ((request.getStatus() == TaskStatus.PENDING_OWNER_APPROVAL || request.getStatus() == TaskStatus.APPROVED)
                && task.getCompletedAt() == null) {
            task.setCompletedAt(Instant.now());
        }

        ProjectTask saved = taskRepository.save(task);

        if (request.getNote() != null && !request.getNote().isBlank()) {
            User actor = securityUtil.requireCurrentUser();
            ProjectUpdateType type = request.getStatus() == TaskStatus.ISSUE_REPORTED
                    ? ProjectUpdateType.ISSUE
                    : ProjectUpdateType.PROGRESS;
            updateRepository.save(ProjectUpdate.builder()
                    .order(saved.getOrder())
                    .task(saved)
                    .updatedBy(actor)
                    .updateType(type)
                    .message(request.getNote().trim())
                    .visibleToCustomer(false)
                    .build());
        }

        if (!isOwner) {
            if (request.getStatus() == TaskStatus.ISSUE_REPORTED) {
                notificationService.notifyOwners(
                        "Worker Reported Issue: " + saved.getTitle(),
                        "Order " + saved.getOrder().getOrderNumber()
                                + (request.getNote() != null ? " — " + request.getNote().trim() : ""),
                        "TASK",
                        saved.getId()
                );
            } else if (request.getStatus() == TaskStatus.PENDING_OWNER_APPROVAL) {
                notificationService.notifyOwners(
                        "Task Ready for Approval: " + saved.getTitle(),
                        "Order " + saved.getOrder().getOrderNumber(),
                        "TASK",
                        saved.getId()
                );
            }
        } else if (request.getStatus() == TaskStatus.APPROVED) {
            if (saved.getAssignedBatch() != null) {
                for (WorkerBatchMember member : batchMemberRepository.findAllByBatchId(saved.getAssignedBatch().getId())) {
                    if (member.getWorker().getDeletedAt() == null) {
                        notificationService.notifyUser(
                                member.getWorker(),
                                "Task Approved: " + saved.getTitle(),
                                "Owner approved batch work on " + saved.getOrder().getOrderNumber(),
                                "TASK",
                                saved.getId()
                        );
                    }
                }
            } else if (saved.getAssignedWorker() != null) {
                notificationService.notifyUser(
                        saved.getAssignedWorker(),
                        "Task Approved: " + saved.getTitle(),
                        "Owner approved your work on " + saved.getOrder().getOrderNumber(),
                        "TASK",
                        saved.getId()
                );
            }
        }

        return ProjectTaskResponse.from(saved, !isOwner);
    }

    @Transactional(readOnly = true)
    public List<ProjectUpdateResponse> listOrderUpdates(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        boolean isOwner = securityUtil.isOwner();
        Long currentUserId = securityUtil.requireCurrentUserId();

        if (isOwner) {
            return updateRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId)
                    .stream().map(ProjectUpdateResponse::from).toList();
        }
        if (securityUtil.isWorker() && isWorkerAssignedToOrder(orderId, currentUserId)) {
            return updateRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId)
                    .stream().map(ProjectUpdateResponse::from).toList();
        }
        if (order.getCustomer().getId().equals(currentUserId)) {
            return updateRepository.findAllByOrderIdAndVisibleToCustomerTrueOrderByCreatedAtDesc(orderId)
                    .stream().map(ProjectUpdateResponse::from).toList();
        }
        throw new AccessDeniedException("You do not have permission to view updates for this order");
    }

    @Transactional
    public ProjectUpdateResponse createUpdate(ProjectUpdateRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.getOrderId()));

        boolean isOwner = securityUtil.isOwner();
        User actor = securityUtil.requireCurrentUser();

        if (!isOwner && (!securityUtil.isWorker() || !isWorkerAssignedToOrder(order.getId(), actor.getId()))) {
            throw new AccessDeniedException("You do not have permission to post updates on this order");
        }

        ProjectTask task = null;
        if (request.getTaskId() != null) {
            task = taskRepository.findById(request.getTaskId())
                    .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + request.getTaskId()));
            if (!task.getOrder().getId().equals(order.getId())) {
                throw new BadRequestException("Task does not belong to order " + order.getId());
            }
        }

        boolean visibleToCustomer = isOwner && Boolean.TRUE.equals(request.getVisibleToCustomer());
        ProjectUpdateType updateType = request.getUpdateType() != null
                ? request.getUpdateType()
                : ProjectUpdateType.PROGRESS;

        ProjectUpdate update = ProjectUpdate.builder()
                .order(order)
                .task(task)
                .updatedBy(actor)
                .updateType(updateType)
                .message(trimToNull(request.getMessage()))
                .photoUrl(trimToNull(request.getPhotoUrl()))
                .publicId(trimToNull(request.getPublicId()))
                .visibleToCustomer(visibleToCustomer)
                .build();

        ProjectUpdate saved = updateRepository.save(update);

        if (!isOwner) {
            notificationService.notifyOwners(
                    "Worker Update on " + order.getOrderNumber(),
                    actor.getFullName() + ": " + (saved.getMessage() != null ? saved.getMessage() : saved.getUpdateType().name()),
                    "ORDER",
                    order.getId()
            );
        } else if (visibleToCustomer) {
            notificationService.notifyUser(
                    order.getCustomer(),
                    "New Progress Update for " + order.getOrderNumber(),
                    saved.getMessage() != null ? saved.getMessage() : "A progress photo has been shared.",
                    "ORDER",
                    order.getId()
            );
        }

        return ProjectUpdateResponse.from(saved);
    }

    @Transactional
    public ProjectUpdateResponse uploadAndCreateUpdate(
            Long orderId,
            Long taskId,
            ProjectUpdateType updateType,
            String message,
            boolean visibleToCustomer,
            MultipartFile file) {
        MediaUploadResponse uploaded = cloudinaryService.uploadImage(file, "updates", securityUtil.isOwner());
        ProjectUpdateRequest req = new ProjectUpdateRequest();
        req.setOrderId(orderId);
        req.setTaskId(taskId);
        req.setUpdateType(updateType != null ? updateType : ProjectUpdateType.PHOTO);
        req.setMessage(message);
        req.setPhotoUrl(uploaded.getUrl());
        req.setPublicId(uploaded.getPublicId());
        req.setVisibleToCustomer(visibleToCustomer);
        return createUpdate(req);
    }

    @Transactional
    public ProjectUpdateResponse updateVisibility(Long updateId, boolean visibleToCustomer) {
        ProjectUpdate update = updateRepository.findById(updateId)
                .orElseThrow(() -> new ResourceNotFoundException("Project update not found: " + updateId));
        boolean newlyVisible = !update.isVisibleToCustomer() && visibleToCustomer;
        update.setVisibleToCustomer(visibleToCustomer);
        ProjectUpdate saved = updateRepository.save(update);

        if (newlyVisible) {
            notificationService.notifyUser(
                    saved.getOrder().getCustomer(),
                    "New Progress Update for " + saved.getOrder().getOrderNumber(),
                    saved.getMessage() != null ? saved.getMessage() : "A new workshop photo has been shared.",
                    "ORDER",
                    saved.getOrder().getId()
            );
        }
        return ProjectUpdateResponse.from(saved);
    }

    private boolean isWorkerAssignedToOrder(Long orderId, Long workerUserId) {
        List<Long> batchIds = getWorkerBatchIds(workerUserId);
        return taskRepository.existsAssignmentForOrder(orderId, workerUserId, !batchIds.isEmpty(), batchIds);
    }

    private List<Long> getWorkerBatchIds(Long workerUserId) {
        return batchMemberRepository.findAllByWorkerId(workerUserId).stream()
                .map(m -> m.getBatch().getId())
                .toList();
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
