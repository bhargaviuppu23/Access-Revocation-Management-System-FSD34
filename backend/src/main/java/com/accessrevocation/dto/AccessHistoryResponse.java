package com.accessrevocation.dto;

import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;

import java.time.Instant;

public record AccessHistoryResponse(
        String id,
        String targetUserId,
        String targetUserName,
        String targetUserEmail,
        AccessAction action,
        AccessStatus previousStatus,
        AccessStatus newStatus,
        String performedBy,
        String performedByName,
        Instant timestamp,
        String remarks
) {
    public static AccessHistoryResponse from(AccessHistory entry) {
        return new AccessHistoryResponse(
                entry.getId(),
                entry.getTargetUserId(),
                entry.getTargetUserName(),
                entry.getTargetUserEmail(),
                entry.getAction(),
                entry.getPreviousStatus(),
                entry.getNewStatus(),
                entry.getPerformedBy(),
                entry.getPerformedByName(),
                entry.getTimestamp(),
                entry.getRemarks()
        );
    }
}
