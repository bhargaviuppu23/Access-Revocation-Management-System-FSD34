package com.accessrevocation.dto;

import java.util.List;

public record UserAccessHistoryResponse(
        UserSummaryResponse user,
        List<AccessHistoryResponse> history
) {
}
