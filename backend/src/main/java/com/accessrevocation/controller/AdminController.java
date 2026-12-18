package com.accessrevocation.controller;

import com.accessrevocation.dto.AccessActionRequest;
import com.accessrevocation.dto.AccessHistoryResponse;
import com.accessrevocation.dto.AdminDashboardResponse;
import com.accessrevocation.dto.UserAccessHistoryResponse;
import com.accessrevocation.dto.UserSummaryResponse;
import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;
import com.accessrevocation.security.UserPrincipal;
import com.accessrevocation.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserSummaryResponse>> getAllUsers(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) AccessStatus status,
            @RequestParam(required = false) Role role
    ) {
        return ResponseEntity.ok(adminService.getAllUsers(principal, search, status, role));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> getDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(adminService.getDashboard(principal));
    }

    @PostMapping("/users/{id}/grant")
    public ResponseEntity<UserSummaryResponse> grantAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody(required = false) AccessActionRequest request
    ) {
        return ResponseEntity.ok(adminService.grantAccess(principal, id, request));
    }

    @PostMapping("/users/{id}/revoke")
    public ResponseEntity<UserSummaryResponse> revokeAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody(required = false) AccessActionRequest request
    ) {
        return ResponseEntity.ok(adminService.revokeAccess(principal, id, request));
    }

    @PostMapping("/users/{id}/restore")
    public ResponseEntity<UserSummaryResponse> restoreAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody(required = false) AccessActionRequest request
    ) {
        return ResponseEntity.ok(adminService.restoreAccess(principal, id, request));
    }

    @GetMapping("/users/{id}/history")
    public ResponseEntity<UserAccessHistoryResponse> getUserHistory(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id
    ) {
        return ResponseEntity.ok(adminService.getUserAccessHistory(principal, id));
    }

    @GetMapping("/history")
    public ResponseEntity<List<AccessHistoryResponse>> getAllHistory(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) AccessAction action
    ) {
        return ResponseEntity.ok(adminService.getAllAccessHistory(principal, action));
    }
}
