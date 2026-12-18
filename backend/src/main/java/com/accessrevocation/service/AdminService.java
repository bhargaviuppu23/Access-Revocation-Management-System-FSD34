package com.accessrevocation.service;

import com.accessrevocation.dto.AccessActionRequest;
import com.accessrevocation.dto.AccessHistoryResponse;
import com.accessrevocation.dto.AdminDashboardResponse;
import com.accessrevocation.dto.UserAccessHistoryResponse;
import com.accessrevocation.dto.UserSummaryResponse;
import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;
import com.accessrevocation.exception.AccessDeniedOperationException;
import com.accessrevocation.exception.InvalidOperationException;
import com.accessrevocation.exception.ResourceNotFoundException;
import com.accessrevocation.repository.AccessHistoryRepository;
import com.accessrevocation.repository.UserRepository;
import com.accessrevocation.security.UserPrincipal;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final AccessHistoryRepository accessHistoryRepository;

    public AdminService(UserRepository userRepository, AccessHistoryRepository accessHistoryRepository) {
        this.userRepository = userRepository;
        this.accessHistoryRepository = accessHistoryRepository;
    }

    public List<UserSummaryResponse> getAllUsers(
            UserPrincipal principal,
            String search,
            AccessStatus status,
            Role role
    ) {
        requireActiveAdmin(principal);

        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);

        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(user -> status == null || user.getAccessStatus() == status)
                .filter(user -> role == null || user.getRole() == role)
                .filter(user -> normalizedSearch.isEmpty()
                        || user.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || user.getEmail().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .map(UserSummaryResponse::from)
                .toList();
    }

    public AdminDashboardResponse getDashboard(UserPrincipal principal) {
        requireActiveAdmin(principal);

        long totalUsers = userRepository.count();
        long activeUsers = userRepository.countByAccessStatus(AccessStatus.GRANTED);
        long revokedUsers = userRepository.countByAccessStatus(AccessStatus.REVOKED);
        long adminUsers = userRepository.countByRole(Role.ADMIN);
        long standardUsers = userRepository.countByRole(Role.USER);

        List<AccessHistoryResponse> recentChanges = accessHistoryRepository.findTop20ByOrderByTimestampDesc()
                .stream()
                .map(AccessHistoryResponse::from)
                .toList();

        return new AdminDashboardResponse(
                totalUsers,
                activeUsers,
                revokedUsers,
                adminUsers,
                standardUsers,
                recentChanges
        );
    }

    public UserSummaryResponse grantAccess(UserPrincipal principal, String targetUserId, AccessActionRequest request) {
        return transitionUserAccess(
                principal,
                targetUserId,
                AccessAction.GRANT,
                AccessStatus.GRANTED,
                request != null ? request.remarks() : null,
                "Access granted by administrator."
        );
    }

    public UserSummaryResponse revokeAccess(UserPrincipal principal, String targetUserId, AccessActionRequest request) {
        return transitionUserAccess(
                principal,
                targetUserId,
                AccessAction.REVOKE,
                AccessStatus.REVOKED,
                request != null ? request.remarks() : null,
                "Access revoked by administrator."
        );
    }

    public UserSummaryResponse restoreAccess(UserPrincipal principal, String targetUserId, AccessActionRequest request) {
        User admin = requireActiveAdmin(principal);
        User target = findTargetUser(targetUserId);

        if (target.getId().equals(admin.getId())) {
            throw new InvalidOperationException("Administrators cannot modify their own access status.");
        }

        if (target.getAccessStatus() != AccessStatus.REVOKED) {
            throw new InvalidOperationException("Only users with REVOKED access can be restored.");
        }

        return applyTransition(
                admin,
                target,
                AccessAction.RESTORE,
                AccessStatus.GRANTED,
                request != null ? request.remarks() : null,
                "Revoked access restored by administrator."
        );
    }

    public UserAccessHistoryResponse getUserAccessHistory(UserPrincipal principal, String targetUserId) {
        requireActiveAdmin(principal);
        User target = findTargetUser(targetUserId);

        List<AccessHistoryResponse> history = accessHistoryRepository
                .findByTargetUserIdOrderByTimestampDesc(target.getId())
                .stream()
                .map(AccessHistoryResponse::from)
                .toList();

        return new UserAccessHistoryResponse(UserSummaryResponse.from(target), history);
    }

    public List<AccessHistoryResponse> getAllAccessHistory(UserPrincipal principal, AccessAction action) {
        requireActiveAdmin(principal);

        List<AccessHistory> entries = action == null
                ? accessHistoryRepository.findAllByOrderByTimestampDesc()
                : accessHistoryRepository.findByActionOrderByTimestampDesc(action);

        return entries.stream()
                .map(AccessHistoryResponse::from)
                .toList();
    }

    private UserSummaryResponse transitionUserAccess(
            UserPrincipal principal,
            String targetUserId,
            AccessAction action,
            AccessStatus targetStatus,
            String rawRemarks,
            String defaultRemarks
    ) {
        User admin = requireActiveAdmin(principal);
        User target = findTargetUser(targetUserId);

        if (target.getId().equals(admin.getId())) {
            throw new InvalidOperationException("Administrators cannot modify their own access status.");
        }

        if (target.getAccessStatus() == targetStatus) {
            throw new InvalidOperationException("User access status is already " + targetStatus.name() + ".");
        }

        return applyTransition(admin, target, action, targetStatus, rawRemarks, defaultRemarks);
    }

    private UserSummaryResponse applyTransition(
            User admin,
            User target,
            AccessAction action,
            AccessStatus newStatus,
            String rawRemarks,
            String defaultRemarks
    ) {
        AccessStatus previousStatus = target.getAccessStatus();
        Instant now = Instant.now();

        target.setAccessStatus(newStatus);
        target.setUpdatedAt(now);
        User savedTarget = userRepository.save(target);

        String remarks = (rawRemarks == null || rawRemarks.isBlank())
                ? defaultRemarks
                : rawRemarks.trim();

        AccessHistory historyEntry = new AccessHistory(
                savedTarget.getId(),
                savedTarget.getName(),
                savedTarget.getEmail(),
                action,
                previousStatus,
                newStatus,
                admin.getEmail(),
                admin.getId(),
                admin.getName(),
                now,
                remarks
        );
        accessHistoryRepository.save(historyEntry);

        return UserSummaryResponse.from(savedTarget);
    }

    private User requireActiveAdmin(UserPrincipal principal) {
        User admin = userRepository.findById(principal.getId())
                .orElseThrow(() -> new AccessDeniedOperationException("Administrator account not found."));

        if (admin.getRole() != Role.ADMIN) {
            throw new AccessDeniedOperationException("Only administrators are permitted to perform this operation.");
        }

        if (admin.getAccessStatus() != AccessStatus.GRANTED) {
            throw new AccessDeniedOperationException("Your administrator account does not have active access.");
        }

        return admin;
    }

    private User findTargetUser(String targetUserId) {
        return userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + targetUserId));
    }
}
