package org.example.security;

import org.example.dto.AuthLoginRequest;
import org.example.entity.RevokedJwtToken;
import org.example.entity.Role;
import org.example.entity.User;
import org.example.repository.RevokedJwtTokenRepository;
import org.example.repository.RoleRepository;
import org.example.repository.UserRepository;
import org.example.service.AuthServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class P3SecurityUnitTest {

    private static final String TEST_SECRET = "test-p3-security-secret-key-at-least-32-chars";

    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private RevokedJwtTokenRepository revokedJwtTokenRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private User buildUser(Long userId, String username, String status) {
        Role role = new Role();
        role.setCode("PLAYER");
        User u = new User();
        u.setUserId(userId);
        u.setUsername(username);
        u.setEmail(username + "@test.local");
        u.setDisplayName(username);
        u.setStatus(status);
        u.setRole(role);
        u.setPasswordHash(passwordEncoder.encode("SecretPass123!"));
        return u;
    }

    @Test
    void generatedTokensContainUniqueJtiAndLogoutPersistsRevocation() {
        JwtTokenService jwt = new JwtTokenService(TEST_SECRET, 3_600_000L);
        AuthServiceImpl authService = new AuthServiceImpl(
                userRepository, roleRepository, passwordEncoder, jwt, revokedJwtTokenRepository);

        User activeUser = buildUser(42L, "knight_42", "ACTIVE");
        String t1 = jwt.generateToken(activeUser);
        String t2 = jwt.generateToken(activeUser);

        JwtTokenService.ParsedJwtToken d1 = jwt.parseTokenDetails(t1);
        JwtTokenService.ParsedJwtToken d2 = jwt.parseTokenDetails(t2);

        assertNotNull(d1.jti());
        assertNotNull(d2.jti());
        assertNotEquals(d1.jti(), d2.jti());
        assertEquals(42L, d1.principal().userId());

        when(revokedJwtTokenRepository.existsById(d1.jti())).thenReturn(false);
        authService.logout("Bearer " + t1);

        ArgumentCaptor<RevokedJwtToken> captor = ArgumentCaptor.forClass(RevokedJwtToken.class);
        verify(revokedJwtTokenRepository).save(captor.capture());
        assertEquals(d1.jti(), captor.getValue().getJti());
        assertEquals(42L, captor.getValue().getUserId());
        assertEquals("LOGOUT", captor.getValue().getReason());
    }

    @Test
    void filterRejectsRevokedTokenWith401AndBannedUserWith403() throws Exception {
        JwtTokenService jwt = new JwtTokenService(TEST_SECRET, 3_600_000L);
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(
                jwt, new RestAuthenticationEntryPoint(), revokedJwtTokenRepository, userRepository);

        User activeUser = buildUser(7L, "hero_7", "ACTIVE");
        String token = jwt.generateToken(activeUser);
        String jti = jwt.parseTokenDetails(token).jti();

        // 1. Revoked jti -> 401
        when(revokedJwtTokenRepository.existsById(jti)).thenReturn(true);
        MockHttpServletRequest revokedReq = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        revokedReq.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse revokedRes = new MockHttpServletResponse();
        SecurityContextHolder.clearContext();
        filter.doFilter(revokedReq, revokedRes, new MockFilterChain());
        assertEquals(401, revokedRes.getStatus());
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // 2. Non-revoked token, but user was BANNED -> 403 ACCOUNT_INACTIVE
        when(revokedJwtTokenRepository.existsById(jti)).thenReturn(false);
        when(userRepository.findStatusByUserId(7L)).thenReturn(Optional.of("BANNED"));
        MockHttpServletRequest bannedReq = new MockHttpServletRequest("GET", "/api/v1/progression");
        bannedReq.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse bannedRes = new MockHttpServletResponse();
        SecurityContextHolder.clearContext();
        filter.doFilter(bannedReq, bannedRes, new MockFilterChain());
        assertEquals(403, bannedRes.getStatus());
        assertTrue(bannedRes.getContentAsString().contains("ACCOUNT_INACTIVE"));
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // 3. Non-revoked token & ACTIVE user -> 200 pass-through with SecurityContext populated
        when(userRepository.findStatusByUserId(7L)).thenReturn(Optional.of("ACTIVE"));
        MockHttpServletRequest okReq = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        okReq.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse okRes = new MockHttpServletResponse();
        SecurityContextHolder.clearContext();
        filter.doFilter(okReq, okRes, new MockFilterChain());
        assertEquals(200, okRes.getStatus());
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        SecurityContextHolder.clearContext();
    }

    @Test
    void loginAndSessionRejectNonActiveAccountsWithoutIssuingJwt() {
        JwtTokenService jwt = new JwtTokenService(TEST_SECRET, 3_600_000L);
        AuthServiceImpl authService = new AuthServiceImpl(
                userRepository, roleRepository, passwordEncoder, jwt, revokedJwtTokenRepository);

        for (String blockedStatus : new String[]{"BANNED", "INACTIVE", "PENDING_VERIFICATION"}) {
            User blocked = buildUser(99L, "blocked_" + blockedStatus, blockedStatus);
            when(userRepository.findByUsernameOrEmail(blocked.getUsername())).thenReturn(Optional.of(blocked));
            when(userRepository.findById(99L)).thenReturn(Optional.of(blocked));

            AuthLoginRequest req = new AuthLoginRequest();
            req.setUsernameOrEmail(blocked.getUsername());
            req.setPassword("SecretPass123!");

            assertThrows(SecurityException.class, () -> authService.login(req));
            assertThrows(SecurityException.class, () -> authService.getCurrentSession(99L));
            verify(userRepository, never()).save(blocked);
        }
    }
}
