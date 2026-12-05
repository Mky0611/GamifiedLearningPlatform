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
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenService jwtTokenService;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RevokedJwtTokenRepository revokedJwtTokenRepository;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtTokenService jwtTokenService,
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
            try {
                JwtTokenService.ParsedJwtToken parsed = jwtTokenService.parseTokenDetails(token);
                if (revokedJwtTokenRepository != null) {
                    String jti = parsed.jti();
                    if (jti == null || jti.isBlank() || revokedJwtTokenRepository.existsById(jti)) {
                        throw new BadCredentialsException("Phien dang nhap da dang xuat hoac bi thu hoi");
                    }
                }
                if (userRepository != null) {
                    Optional<String> statusOpt = userRepository.findStatusByUserId(parsed.principal().userId());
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
                }
                AuthenticatedUserPrincipal principal = parsed.principal();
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
}
