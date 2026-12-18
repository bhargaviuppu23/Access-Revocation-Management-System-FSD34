package com.accessrevocation.controller;

import com.accessrevocation.config.SecurityConfig;
import com.accessrevocation.entity.AccessHistory;
import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessAction;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;
import com.accessrevocation.repository.AccessHistoryRepository;
import com.accessrevocation.repository.UserRepository;
import com.accessrevocation.security.CustomUserDetailsService;
import com.accessrevocation.security.JwtAuthenticationFilter;
import com.accessrevocation.security.JwtService;
import com.accessrevocation.security.RestAccessDeniedHandler;
import com.accessrevocation.security.RestAuthenticationEntryPoint;
import com.accessrevocation.service.AdminService;
import com.accessrevocation.service.AuthService;
import com.accessrevocation.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AuthController.class, UserController.class, AdminController.class, HealthController.class})
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        AuthService.class,
        UserService.class,
        AdminService.class
})
class SecurityAndAccessRevocationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private AccessHistoryRepository accessHistoryRepository;

    @MockitoBean
    private MongoTemplate mongoTemplate;

    private User activeUser;
    private User revokedUser;
    private User adminUser;
    private String activeUserToken;
    private String revokedUserToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
        Instant now = Instant.now();

        activeUser = new User("Active User", "active@example.com", encoder.encode("Pass1234!"),
                Role.USER, AccessStatus.GRANTED, now, now);
        activeUser.setId("u-active");

        revokedUser = new User("Revoked User", "revoked@example.com", encoder.encode("Pass1234!"),
                Role.USER, AccessStatus.REVOKED, now, now);
        revokedUser.setId("u-revoked");

        adminUser = new User("Admin User", "admin@example.com", encoder.encode("Admin1234!"),
                Role.ADMIN, AccessStatus.GRANTED, now, now);
        adminUser.setId("u-admin");

        activeUserToken = jwtService.generateToken(activeUser);
        revokedUserToken = jwtService.generateToken(revokedUser);
        adminToken = jwtService.generateToken(adminUser);

        when(userRepository.findByEmailIgnoreCase("active@example.com")).thenReturn(Optional.of(activeUser));
        when(userRepository.findByEmailIgnoreCase("revoked@example.com")).thenReturn(Optional.of(revokedUser));
        when(userRepository.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(adminUser));

        when(userRepository.findById("u-active")).thenReturn(Optional.of(activeUser));
        when(userRepository.findById("u-revoked")).thenReturn(Optional.of(revokedUser));
        when(userRepository.findById("u-admin")).thenReturn(Optional.of(adminUser));
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tamperedJwtTokenIsRejectedWith401() throws Exception {
        String tampered = activeUserToken.substring(0, activeUserToken.length() - 4) + "abcd";
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + tampered))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registrationAlwaysEnforcesUserRoleEvenIfRoleSentInBody() throws Exception {
        when(userRepository.existsByEmailIgnoreCase("newbie@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("u-new");
            return u;
        });

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "New User",
                                  "email": "newbie@example.com",
                                  "password": "Password123!",
                                  "role": "ADMIN"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andExpect(jsonPath("$.user.accessStatus").value("GRANTED"));
    }

    @Test
    void standardUserCannotCallAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + activeUserToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/users/u-revoked/restore")
                        .header("Authorization", "Bearer " + activeUserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\": \"Self restore\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void revokedUserCanViewAccessStatusButCannotPerformRestrictedOperations() throws Exception {
        AccessHistory entry = new AccessHistory(
                "u-revoked", "Revoked User", "revoked@example.com",
                AccessAction.REVOKE, AccessStatus.GRANTED, AccessStatus.REVOKED,
                "admin@example.com", "u-admin", "Admin User", Instant.now(), "Violation"
        );
        when(accessHistoryRepository.findByTargetUserIdOrderByTimestampDesc("u-revoked"))
                .thenReturn(List.of(entry));

        mockMvc.perform(get("/api/users/me/access-status")
                        .header("Authorization", "Bearer " + revokedUserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessStatus").value("REVOKED"))
                .andExpect(jsonPath("$.canSelfRestore").value(false))
                .andExpect(jsonPath("$.lastChangedBy").value("admin@example.com"));

        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + revokedUserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Hack Attempt\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users/me/protected-check")
                        .header("Authorization", "Bearer " + revokedUserToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanRevokeAndRestoreUserAccess() throws Exception {
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(accessHistoryRepository.save(any(AccessHistory.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(post("/api/admin/users/u-active/revoke")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\": \"Suspended pending review\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessStatus").value("REVOKED"));

        mockMvc.perform(post("/api/admin/users/u-active/restore")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\": \"Review complete\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessStatus").value("GRANTED"));
    }
}
