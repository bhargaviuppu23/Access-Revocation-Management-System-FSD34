package com.accessrevocation.dto;

import java.util.List;

public record AdminDashboardResponse(
        long totalUsers,
        long activeUsers,
        long revokedUsers,
        long adminUsers,
        long standardUsers,
        List<AccessHistoryResponse> recentChanges
) {
}
