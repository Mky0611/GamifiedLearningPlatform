package org.example.security;

import org.example.controller.AccountController;
import org.example.controller.AuthController;
import org.example.dto.AuthLoginRequest;
import org.example.dto.HomeOverviewDto;
import org.example.entity.Role;
import org.example.entity.User;
import org.example.repository.RevokedJwtTokenRepository;
import org.example.repository.RoleRepository;
import org.example.repository.UserRepository;
import org.example.service.AccountService;
import org.example.service.AuthServiceImpl;
import org.example.service.GameService;
import org.example.service.HomeServiceImpl;
import org.example.service.LexRaidService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class BackendSecurityHardeningTest {

    private static final String STRONG_SECRET = "LexRaid-Prod-2026-Strong-Random-Key-9X7Q2M";

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private RevokedJwtTokenRepository revokedJwtTokenRepository;
    @Mock private AccountService accountService;
    @Mock private GameService gameService;
    @Mock private LexRaidService lexRaidService;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private User buildUser(Long id, String username, String roleCode, String status) {
        Role role = new Role();
        role.setCode(roleCode);
        User user = new User();
        user.setUserId(id);
        user.setUsername(username);
        user.setEmail(username + "@lexraid.local");
        user.setDisplayName(username);
        user.setRole(role);
        user.setStatus(status);
        user.setPasswordHash(passwordEncoder.encode("StrongPass123!"));
        user.setLevelCurrent(4);
        user.setXpTotal(900);
        user.setCoins(500);
        return user;
    }

    @Test
    void jwtProdRejectsPlaceholdersAndLowEntropyAndHandlesJsonEscaping() {
        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("prod");

        assertThrows(IllegalStateException.class, () ->
                new JwtTokenService("your_secure_jwt_secret_key_here_extra_len", 3_600_000L, prodEnv));
        assertThrows(IllegalStateException.class, () ->
                new JwtTokenService("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", 3_600_000L, prodEnv));

        JwtTokenService jwt = new JwtTokenService(STRONG_SECRET, 3_600_000L, prodEnv);
        User trickyUser = buildUser(11L, "hero\"quote\\slash", "USER", "ACTIVE");
        String token = jwt.generateToken(trickyUser);
        AuthenticatedUserPrincipal parsed = jwt.parseAndValidate(token);
        assertEquals(11L, parsed.userId());
        assertEquals("hero\"quote\\slash", parsed.username());
        assertEquals("USER", parsed.role());
    }

    @Test
    void filterOverridesStaleJwtRoleWithLiveDbRoleAndAllowsExpiredLogoutOnly() throws Exception {
        JwtTokenService jwt = new JwtTokenService(STRONG_SECRET, 3_600_000L);
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(
                jwt, new RestAuthenticationEntryPoint(), revokedJwtTokenRepository, userRepository);

        User staleAdmin = buildUser(55L, "demoted_admin", "ADMIN", "ACTIVE");
        String token = jwt.generateToken(staleAdmin);
        String jti = jwt.parseTokenDetails(token).jti();

        when(revokedJwtTokenRepository.existsById(jti)).thenReturn(false);
        when(userRepository.findStatusByUserId(55L)).thenReturn(Optional.of("ACTIVE"));
        when(userRepository.findRoleCodeByUserId(55L)).thenReturn(Optional.of("USER"));

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        req.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse res = new MockHttpServletResponse();
        SecurityContextHolder.clearContext();
        filter.doFilter(req, res, new MockFilterChain());

        assertEquals(200, res.getStatus());
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(auth);
        assertTrue(auth.getAuthorities().stream().anyMatch(a -> "ROLE_USER".equals(a.getAuthority())));
        assertFalse(auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority())));
        SecurityContextHolder.clearContext();

        // Expired token on /api/v1/auth/logout passes filter (200), but fails on /api/v1/auth/me (401)
        String expired = jwt.generateTokenWithTtl(staleAdmin, -5_000L);
        String expJti = jwt.parseTokenDetailsAllowingExpired(expired).jti();
        when(revokedJwtTokenRepository.existsById(expJti)).thenReturn(false);

        MockHttpServletRequest logoutReq = new MockHttpServletRequest("POST", "/api/v1/auth/logout");
        logoutReq.addHeader("Authorization", "Bearer " + expired);
        MockHttpServletResponse logoutRes = new MockHttpServletResponse();
        filter.doFilter(logoutReq, logoutRes, new MockFilterChain());
        assertEquals(200, logoutRes.getStatus());

        MockHttpServletRequest meExpReq = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        meExpReq.addHeader("Authorization", "Bearer " + expired);
        MockHttpServletResponse meExpRes = new MockHttpServletResponse();
        filter.doFilter(meExpReq, meExpRes, new MockFilterChain());
        assertEquals(401, meExpRes.getStatus());

        // Tampered expired token must still fail
        assertThrows(BadCredentialsException.class, () -> jwt.parseTokenDetailsAllowingExpired(expired + "x"));
    }

    @Test
    void loginUsesGenericErrorWithoutEnumerationAndRateLimitsWith429() throws Exception {
        JwtTokenService jwt = new JwtTokenService(STRONG_SECRET, 3_600_000L);
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-07T10:00:00Z"), ZoneOffset.UTC);
        LoginRateLimiter rateLimiter = new LoginRateLimiter(3, 900, 600, fixedClock);
        AuthServiceImpl authService = new AuthServiceImpl(
                userRepository, roleRepository, passwordEncoder, jwt, revokedJwtTokenRepository, rateLimiter);

        User existing = buildUser(12L, "knight_real", "USER", "ACTIVE");
        when(userRepository.findByUsernameOrEmail("ghost_user")).thenReturn(Optional.empty());
        when(userRepository.findByUsernameOrEmail("knight_real")).thenReturn(Optional.of(existing));

        AuthLoginRequest unknownReq = new AuthLoginRequest();
        unknownReq.setUsernameOrEmail("ghost_user");
        unknownReq.setPassword("WrongPass1!");

        AuthLoginRequest wrongPwdReq = new AuthLoginRequest();
        wrongPwdReq.setUsernameOrEmail("knight_real");
        wrongPwdReq.setPassword("WrongPass1!");

        IllegalArgumentException ex1 = assertThrows(IllegalArgumentException.class,
                () -> authService.login(unknownReq, "10.0.0.1"));
        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class,
                () -> authService.login(wrongPwdReq, "10.0.0.2"));
        assertEquals(AuthServiceImpl.INVALID_CREDENTIALS_MESSAGE, ex1.getMessage());
        assertEquals(ex1.getMessage(), ex2.getMessage());

        // Exhaust 3 failures on same IP -> 4th attempt returns HTTP 429 via AuthController
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new AuthController(authService)).build();
        String badBody = "{\"usernameOrEmail\":\"knight_real\",\"password\":\"WrongPass1!\"}";
        mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("192.168.1.9"); return r; })
                        .contentType("application/json").content(badBody))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("192.168.1.9"); return r; })
                        .contentType("application/json").content(badBody))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("192.168.1.9"); return r; })
                        .contentType("application/json").content(badBody))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void accountControllerSanitizesUnexpectedExceptionsAs500() throws Exception {
        when(accountService.getCatalog()).thenThrow(new RuntimeException("SQLServerException: Invalid column dbo.secret_col"));
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new AccountController(accountService)).build();

        mvc.perform(get("/api/v1/account/options"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Da xay ra loi he thong, vui long thu lai sau"));
    }

    @Test
    void homeOverviewMinimizesLeaderboardPiiAndHandlesMissingStages() {
        User u = buildUser(77L, "top_hero", "USER", "ACTIVE");
        when(gameService.getFeaturedGames()).thenReturn(List.of());
        when(userRepository.findTop8ByStatusOrderByXpTotalDesc("ACTIVE")).thenReturn(List.of(u));
        when(lexRaidService.getRecommendedStage()).thenThrow(new IllegalStateException("Chua co stage"));

        HomeServiceImpl homeService = new HomeServiceImpl(gameService, lexRaidService, userRepository);
        HomeOverviewDto overview = homeService.getHomeOverview();

        assertNull(overview.getRecommendedStage());
        assertEquals(1, overview.getLeaderboardPreview().size());
        assertNull(overview.getLeaderboardPreview().get(0).getUserId());
        assertNull(overview.getLeaderboardPreview().get(0).getCoins());
        assertEquals("top_hero", overview.getLeaderboardPreview().get(0).getUsername());
        assertEquals(900, overview.getLeaderboardPreview().get(0).getXpTotal());
    }
}
