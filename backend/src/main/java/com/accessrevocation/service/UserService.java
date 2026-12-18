package com.accessrevocation.service;

import com.accessrevocation.dto.AccessHistoryResponse;
import com.accessrevocation.dto.AccessStatusResponse;
import com.accessrevocation.dto.UpdateProfileRequest;
import com.accessrevocation.dto.UserSummaryResponse;
import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.exception.AccessDeniedOperationException;
import com.accessrevocation.exception.ResourceNotFoundException;
import com.accessrevocation.repository.AccessHistoryRepository;
import com.accessrevocation.repository.UserRepository;
import com.accessrevocation.security.UserPrincipal;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final AccessHistoryRepository accessHistoryRepository;

    public UserService(UserRepository userRepository, AccessHistoryRepository accessHistoryRepository) {
        this.userRepository = userRepository;
        this.accessHistoryRepository = accessHistoryRepository;
    }

    public UserSummaryResponse getCurrentUser(UserPrincipal principal) {
        User user = loadFreshUser(principal.getId());
        return UserSummaryResponse.from(user);
    }

    public AccessStatusResponse getCurrentUserAccessStatus(UserPrincipal principal) {
        User user = loadFreshUser(principal.getId());
        List<AccessHistory> entries = accessHistoryRepository.findByTargetUserIdOrderByTimestampDesc(user.getId());
        AccessHistory latest = entries.isEmpty() ? null : entries.get(0);

        boolean active = user.getAccessStatus() == AccessStatus.GRANTED;
        String statusMessage = active
                ? "Your account access is active and in good standing."
                : "Your access has been revoked by an administrator. Only an administrator can restore access. Restricted operations are disabled.";

        List<AccessHistoryResponse> historyResponses = entries.stream()
                .map(AccessHistoryResponse::from)
                .toList();

        return new AccessStatusResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getAccessStatus(),
                active,
                false,
                statusMessage,
                latest != null ? latest.getAction() : null,
                latest != null ? latest.getPerformedBy() : null,
                latest != null ? latest.getPerformedByName() : null,
                latest != null ? latest.getTimestamp() : null,
                latest != null ? latest.getRemarks() : null,
                user.getCreatedAt(),
                user.getUpdatedAt(),
                historyResponses
        );
    }

    public UserSummaryResponse updateOwnProfile(UserPrincipal principal, UpdateProfileRequest request) {
        User user = loadFreshUser(principal.getId());
        requireActiveAccess(user);

        user.setName(request.name().trim());
        user.setUpdatedAt(Instant.now());
        User updated = userRepository.save(user);
        return UserSummaryResponse.from(updated);
    }

    public Map<String, Object> verifyActiveAccess(UserPrincipal principal) {
        User user = loadFreshUser(principal.getId());
        requireActiveAccess(user);

        return Map.of(
                "userId", user.getId(),
                "email", user.getEmail(),
                "accessStatus", user.getAccessStatus().name(),
                "authorized", true,
                "verifiedAt", Instant.now(),
                "message", "Protected operation permitted: your account access is currently GRANTED."
        );
    }

    private User loadFreshUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user record was not found."));
    }

    private void requireActiveAccess(User user) {
        if (user.getAccessStatus() != AccessStatus.GRANTED) {
            throw new AccessDeniedOperationException(
                    "Your access has been revoked by an administrator. Restricted operations are blocked until an administrator restores your access."
            );
        }
    }
}
