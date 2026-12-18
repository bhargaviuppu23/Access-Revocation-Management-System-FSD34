package com.accessrevocation.service;

import com.accessrevocation.dto.AccessActionRequest;
import com.accessrevocation.dto.AccessStatusResponse;
import com.accessrevocation.dto.RegisterRequest;
import com.accessrevocation.dto.UpdateProfileRequest;
import com.accessrevocation.dto.UserSummaryResponse;
import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;
import com.accessrevocation.exception.AccessDeniedOperationException;
import com.accessrevocation.exception.DuplicateResourceException;
import com.accessrevocation.exception.InvalidOperationException;
import com.accessrevocation.repository.AccessHistoryRepository;
import com.accessrevocation.repository.UserRepository;
import com.accessrevocation.security.JwtService;
import com.accessrevocation.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminAndRevocationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AccessHistoryRepository accessHistoryRepository;

    @Mock
    private AuthenticationManager authenticationManager;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;
    private UserService userService;
    private AdminService adminService;

    private User standardUser;
    private User adminUser;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        jwtService = new JwtService("test-jwt-secret-key-at-least-32-characters-long-12345", 3600000L);
        jwtService.init();

        authService = new AuthService(userRepository, passwordEncoder, jwtService, authenticationManager);
        userService = new UserService(userRepository, accessHistoryRepository);
        adminService = new AdminService(userRepository, accessHistoryRepository);

        Instant now = Instant.now();
        standardUser = new User("Alice User", "alice@example.com", passwordEncoder.encode("Password123!"),
                Role.USER, AccessStatus.GRANTED, now, now);
        standardUser.setId("user-1");

        adminUser = new User("Root Admin", "admin@example.com", passwordEncoder.encode("AdminPass123!"),
                Role.ADMIN, AccessStatus.GRANTED, now, now);
        adminUser.setId("admin-1");
    }

    @Test
    void registerAlwaysCreatesUserRoleWithHashedPassword() {
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("user-1");
            return u;
        });

        var response = authService.register(new RegisterRequest("Alice User", "Alice@Example.com", "Password123!"));

        assertEquals(Role.USER, response.user().role());
        assertEquals(AccessStatus.GRANTED, response.user().accessStatus());
        assertEquals("alice@example.com", response.user().email());
        assertNotNull(response.token());

        ArgumentCaptor<User> savedCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(savedCaptor.capture());
        assertNotEquals("Password123!", savedCaptor.getValue().getPassword());
        assertTrue(passwordEncoder.matches("Password123!", savedCaptor.getValue().getPassword()));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(true);
        assertThrows(DuplicateResourceException.class,
                () -> authService.register(new RegisterRequest("Alice", "alice@example.com", "Password123!")));
    }

    @Test
    void adminRevokesAndRestoresUserAccessAndRecordsHistory() {
        when(userRepository.findById("admin-1")).thenReturn(Optional.of(adminUser));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(standardUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(accessHistoryRepository.save(any(AccessHistory.class))).thenAnswer(inv -> inv.getArgument(0));

        UserPrincipal adminPrincipal = new UserPrincipal(adminUser);

        UserSummaryResponse revoked = adminService.revokeAccess(adminPrincipal, "user-1", new AccessActionRequest("Policy violation"));
        assertEquals(AccessStatus.REVOKED, revoked.accessStatus());

        ArgumentCaptor<AccessHistory> historyCaptor = ArgumentCaptor.forClass(AccessHistory.class);
        verify(accessHistoryRepository, times(1)).save(historyCaptor.capture());
        AccessHistory revokeEvent = historyCaptor.getValue();
        assertEquals(AccessAction.REVOKE, revokeEvent.getAction());
        assertEquals(AccessStatus.GRANTED, revokeEvent.getPreviousStatus());
        assertEquals(AccessStatus.REVOKED, revokeEvent.getNewStatus());
        assertEquals("admin@example.com", revokeEvent.getPerformedBy());
        assertEquals("Policy violation", revokeEvent.getRemarks());

        UserSummaryResponse restored = adminService.restoreAccess(adminPrincipal, "user-1", new AccessActionRequest("Verified cleared"));
        assertEquals(AccessStatus.GRANTED, restored.accessStatus());
    }

    @Test
    void revokedUserCanViewStatusButCannotPerformRestrictedOperations() {
        standardUser.setAccessStatus(AccessStatus.REVOKED);
        AccessHistory revokeRecord = new AccessHistory(
                "user-1", "Alice User", "alice@example.com",
                AccessAction.REVOKE, AccessStatus.GRANTED, AccessStatus.REVOKED,
                "admin@example.com", "admin-1", "Root Admin", Instant.now(), "Security audit"
        );
        when(userRepository.findById("user-1")).thenReturn(Optional.of(standardUser));
        when(accessHistoryRepository.findByTargetUserIdOrderByTimestampDesc("user-1")).thenReturn(List.of(revokeRecord));

        UserPrincipal userPrincipal = new UserPrincipal(standardUser);
        AccessStatusResponse status = userService.getCurrentUserAccessStatus(userPrincipal);

        assertEquals(AccessStatus.REVOKED, status.accessStatus());
        assertFalse(status.active());
        assertFalse(status.canSelfRestore());
        assertEquals("admin@example.com", status.lastChangedBy());
        assertEquals("Security audit", status.lastRemarks());

        assertThrows(AccessDeniedOperationException.class,
                () -> userService.updateOwnProfile(userPrincipal, new UpdateProfileRequest("Alice Updated")));
        assertThrows(AccessDeniedOperationException.class,
                () -> userService.verifyActiveAccess(userPrincipal));
    }

    @Test
    void nonAdminCannotPerformAdminAccessControlActions() {
        when(userRepository.findById("user-1")).thenReturn(Optional.of(standardUser));
        UserPrincipal userPrincipal = new UserPrincipal(standardUser);

        assertThrows(AccessDeniedOperationException.class,
                () -> adminService.restoreAccess(userPrincipal, "user-1", new AccessActionRequest("Self restore attempt")));
    }

    @Test
    void adminCannotRevokeOwnAccess() {
        when(userRepository.findById("admin-1")).thenReturn(Optional.of(adminUser));
        UserPrincipal adminPrincipal = new UserPrincipal(adminUser);

        assertThrows(InvalidOperationException.class,
                () -> adminService.revokeAccess(adminPrincipal, "admin-1", new AccessActionRequest("Oops")));
    }
}
