package com.accessrevocation.dto;

import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;

import java.time.Instant;
import java.util.List;

public record AccessStatusResponse(
        String userId,
        String name,
        String email,
        Role role,
        AccessStatus accessStatus,
        boolean active,
        boolean canSelfRestore,
        String statusMessage,
        AccessAction lastAction,
        String lastChangedBy,
        String lastChangedByName,
        Instant lastChangedAt,
        String lastRemarks,
        Instant createdAt,
        Instant updatedAt,
        List<AccessHistoryResponse> history
) {
}
