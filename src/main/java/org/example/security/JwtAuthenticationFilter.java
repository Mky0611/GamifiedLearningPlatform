package org.example.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.example.repository.RevokedJwtTokenRepository;
import org.example.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final String LOGOUT_PATH = "/api/v1/auth/logout";

    private final JwtTokenService jwtTokenService;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RevokedJwtTokenRepository revokedJwtTokenRepository;
    private final UserRepository userRepository;

    // Package-private constructor for isolated unit tests in org.example.security only
    JwtAuthenticationFilter(JwtTokenService jwtTokenService,
                            RestAuthenticationEntryPoint authenticationEntryPoint) {
        this(jwtTokenService, authenticationEntryPoint, null, null);
    }

    @Autowired
    public JwtAuthenticationFilter(JwtTokenService jwtTokenService,
                                   RestAuthenticationEntryPoint authenticationEntryPoint,
                                   RevokedJwtTokenRepository revokedJwtTokenRepository,
                                   UserRepository userRepository) {
        this.jwtTokenService = jwtTokenService;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.revokedJwtTokenRepository = revokedJwtTokenRepository;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            String token = header.substring(BEARER_PREFIX.length()).trim();
            boolean isLogoutEndpoint = isLogoutRequest(request);
            try {
                JwtTokenService.ParsedJwtToken parsed;
                boolean expiredLogout = false;
                try {
                    parsed = jwtTokenService.parseTokenDetails(token);
                } catch (JwtExpiredException expiredEx) {
                    if (!isLogoutEndpoint) {
                        throw expiredEx;
                    }
                    // On /api/v1/auth/logout, allow validly-signed expired tokens to pass through
                    // unless already revoked; invalid/tampered signatures still fail with 401.
                    parsed = jwtTokenService.parseTokenDetailsAllowingExpired(token);
                    expiredLogout = true;
                }

                if (revokedJwtTokenRepository != null) {
                    String jti = parsed.jti();
                    if (jti == null || jti.isBlank() || revokedJwtTokenRepository.existsById(jti)) {
                        throw new BadCredentialsException("Phien dang nhap da dang xuat hoac bi thu hoi");
                    }
                }

                if (expiredLogout) {
                    SecurityContextHolder.clearContext();
                    filterChain.doFilter(request, response);
                    return;
                }

                String effectiveRole = parsed.principal().role();
                if (userRepository != null) {
                    Long userId = parsed.principal().userId();
                    Optional<String> statusOpt = userRepository.findStatusByUserId(userId);
                    if (statusOpt.isEmpty()) {
                        throw new BadCredentialsException("Tai khoan khong con ton tai");
                    }
                    String status = statusOpt.get() != null ? statusOpt.get().trim() : "";
                    if (!"ACTIVE".equalsIgnoreCase(status)) {
                        SecurityContextHolder.clearContext();
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                        String safeStatus = status.replace("\"", "'");
                        response.getWriter().write("{\"success\":false,\"errorCode\":\"ACCOUNT_INACTIVE\",\"message\":\"Tai khoan khong o trang thai ACTIVE (" + safeStatus + ")\",\"data\":null}");
                        return;
                    }
                    Optional<String> liveRoleOpt = userRepository.findRoleCodeByUserId(userId);
                    if (liveRoleOpt != null && liveRoleOpt.isPresent() && !liveRoleOpt.get().isBlank()) {
                        effectiveRole = liveRoleOpt.get().trim().toUpperCase(Locale.ROOT);
                    }
                }

                AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(
                        parsed.principal().userId(),
                        parsed.principal().username(),
                        effectiveRole != null && !effectiveRole.isBlank() ? effectiveRole : "USER"
                );
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + principal.role()))
                );
                SecurityContextHolder.getContext().setAuthentication(authToken);
            } catch (AuthenticationException ex) {
                SecurityContextHolder.clearContext();
                authenticationEntryPoint.commence(request, response, ex);
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private static boolean isLogoutRequest(HttpServletRequest request) {
        if (request == null) {
            return false;
        }
        String uri = request.getRequestURI();
        return "POST".equalsIgnoreCase(request.getMethod())
                && uri != null
                && (LOGOUT_PATH.equals(uri) || uri.endsWith(LOGOUT_PATH));
    }
}
