package com.jmjwelding.quotation.dto;

import com.jmjwelding.quotation.QuotationRevision;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.Map;

@Data
@Builder
public class QuotationRevisionResponse {
    private Long id;
    private int versionNumber;
    private Map<String, Object> snapshotPayload;
    private String changeSummary;
    private Instant createdAt;

    public static QuotationRevisionResponse from(QuotationRevision rev) {
        return QuotationRevisionResponse.builder()
                .id(rev.getId())
                .versionNumber(rev.getVersionNumber())
                .snapshotPayload(rev.getSnapshotPayload())
                .changeSummary(rev.getChangeSummary())
                .createdAt(rev.getCreatedAt())
                .build();
    }
}
