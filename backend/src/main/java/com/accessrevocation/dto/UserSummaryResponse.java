package com.accessrevocation.dto;

import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;

import java.time.Instant;

public record UserSummaryResponse(
        String id,
        String name,
        String email,
        Role role,
        AccessStatus accessStatus,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserSummaryResponse from(User user) {
        return new UserSummaryResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getAccessStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
