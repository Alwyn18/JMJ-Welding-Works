package com.jmjwelding.user.dto;

import com.jmjwelding.user.User;
import com.jmjwelding.user.WorkerBatch;
import com.jmjwelding.user.WorkerBatchMember;
import com.jmjwelding.user.WorkerProfile;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class WorkerBatchResponse {
    private Long id;
    private String batchCode;
    private String name;
    private String speciality;
    private Long leadWorkerId;
    private String leadWorkerName;
    private boolean active;
    private int memberCount;
    private List<MemberSummary> members;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @Builder
    public static class MemberSummary {
        private Long id;
        private String fullName;
        private String mobileNumber;
        private String jobRole;
        private String skills;
        private boolean available;
    }

    public static WorkerBatchResponse from(WorkerBatch batch, Map<Long, WorkerProfile> profilesByUserId) {
        List<MemberSummary> memberList = batch.getMembers() == null ? List.of() : batch.getMembers().stream()
                .map(WorkerBatchMember::getWorker)
                .filter(u -> u.getDeletedAt() == null)
                .map(u -> {
                    WorkerProfile profile = profilesByUserId.get(u.getId());
                    return MemberSummary.builder()
                            .id(u.getId())
                            .fullName(u.getFullName())
                            .mobileNumber(u.getMobileNumber())
                            .jobRole(profile != null ? profile.getJobRole() : "Worker")
                            .skills(profile != null ? profile.getSkills() : null)
                            .available(profile == null || profile.isAvailable())
                            .build();
                })
                .toList();

        User lead = batch.getLeadWorker();
        return WorkerBatchResponse.builder()
                .id(batch.getId())
                .batchCode(batch.getBatchCode())
                .name(batch.getName())
                .speciality(batch.getSpeciality())
                .leadWorkerId(lead != null ? lead.getId() : null)
                .leadWorkerName(lead != null ? lead.getFullName() : null)
                .active(batch.isActive())
                .memberCount(memberList.size())
                .members(memberList)
                .createdAt(batch.getCreatedAt())
                .updatedAt(batch.getUpdatedAt())
                .build();
    }
}
