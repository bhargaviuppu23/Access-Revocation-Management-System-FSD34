package com.accessrevocation.dto;

import jakarta.validation.constraints.Size;

public record AccessActionRequest(
        @Size(max = 500, message = "Remarks cannot exceed 500 characters")
        String remarks
) {
}
