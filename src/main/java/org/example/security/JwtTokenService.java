package org.example.security;

import org.example.entity.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * RFC 7519 HS256 JWT issuer and validator backed by JDK crypto and Jackson ObjectMapper.
 */
@Service
public class JwtTokenService {

    private static final String HMAC_ALG = "HmacSHA256";
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();
    private static final ObjectMapper OBJECT_MAPPER = JsonMapper.builder().build();
    private static final int MIN_SECRET_LENGTH = 32;
    private static final int MIN_PROD_UNIQUE_CHARS = 12;
    private static final List<String> FORBIDDEN_PROD_MARKERS = List.of(
            "your_secure",
            "change_me",
            "changeme",
            "placeholder",
            "replace_with",
            "secret_key_here",
            "example",
            "default_secret",
            "test-secret",
            "1234567890"
    );

    private final byte[] signingKey;
    private final long expirationMs;

    public JwtTokenService(
            String configuredSecret,
            long expirationMs
    ) {
        this(configuredSecret, expirationMs, null);
    }

    @Autowired
    public JwtTokenService(
            @Value("${app.security.jwt-secret:}") String configuredSecret,
            @Value("${app.security.jwt-expiration-ms:86400000}") long expirationMs,
            org.springframework.core.env.Environment environment
    ) {
        if (environment != null && java.util.Arrays.asList(environment.getActiveProfiles()).contains("prod")) {
            validateProdSecret(configuredSecret);
        }
        this.signingKey = deriveKey(configuredSecret);
        this.expirationMs = expirationMs > 0 ? expirationMs : 86_400_000L;
    }

    static void validateProdSecret(String configuredSecret) {
        String trimmed = configuredSecret == null ? "" : configuredSecret.trim();
        if (trimmed.length() < MIN_SECRET_LENGTH) {
            throw new IllegalStateException("Profile prod bat buoc cau hinh APP_JWT_SECRET toi thieu 32 ky tu");
        }
        String lower = trimmed.toLowerCase(Locale.ROOT);
        for (String marker : FORBIDDEN_PROD_MARKERS) {
            if (lower.contains(marker)) {
                throw new IllegalStateException("APP_JWT_SECRET trong profile prod khong duoc su dung chuoi mau/placeholder");
            }
        }
        long distinctChars = trimmed.chars().distinct().count();
        if (distinctChars < MIN_PROD_UNIQUE_CHARS) {
            throw new IllegalStateException("APP_JWT_SECRET trong profile prod co entropy qua thap (can it nhat 12 ky tu khac nhau)");
        }
    }

    public String generateToken(User user) {
        return generateTokenWithTtl(user, expirationMs);
    }

    public String generateTokenWithTtl(User user, long ttlMs) {
        if (user == null || user.getUserId() == null) {
            throw new IllegalArgumentException("User khong hop le khi tao JWT");
        }
        long nowSec = Instant.now().getEpochSecond();
        long expSec = nowSec + Math.max(-60L, ttlMs / 1000L);
        String roleCode = "USER";
        if (user.getRole() != null && org.hibernate.Hibernate.isInitialized(user.getRole()) && user.getRole().getCode() != null) {
            roleCode = user.getRole().getCode().trim().toUpperCase(Locale.ROOT);
        }

        Map<String, Object> header = new LinkedHashMap<>();
        header.put("alg", "HS256");
        header.put("typ", "JWT");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("jti", UUID.randomUUID().toString());
        payload.put("sub", String.valueOf(user.getUserId()));
        payload.put("userId", user.getUserId());
        payload.put("username", user.getUsername() != null ? user.getUsername() : "");
        payload.put("role", roleCode);
        payload.put("iat", nowSec);
        payload.put("exp", expSec);

        try {
            byte[] headerBytes = OBJECT_MAPPER.writeValueAsBytes(header);
            byte[] payloadBytes = OBJECT_MAPPER.writeValueAsBytes(payload);
            String encodedHeader = B64_ENC.encodeToString(headerBytes);
            String encodedPayload = B64_ENC.encodeToString(payloadBytes);
            String signingInput = encodedHeader + "." + encodedPayload;
            String encodedSig = B64_ENC.encodeToString(sign(signingInput));
            return signingInput + "." + encodedSig;
        } catch (Exception ex) {
            throw new IllegalStateException("Khong the serialize JWT payload", ex);
        }
    }

    public record ParsedJwtToken(AuthenticatedUserPrincipal principal, String jti, Instant expiresAt) {
    }

    public ParsedJwtToken parseTokenDetails(String token) {
        return parseInternal(token, false);
    }

    /**
     * Validates signature, algorithm, and claims while allowing an expired {@code exp} timestamp.
     * Intended strictly for idempotent logout cleanup of already-expired tokens.
     */
    public ParsedJwtToken parseTokenDetailsAllowingExpired(String token) {
        return parseInternal(token, true);
    }

    public AuthenticatedUserPrincipal parseAndValidate(String token) {
        return parseInternal(token, false).principal();
    }

    private ParsedJwtToken parseInternal(String token, boolean allowExpired) {
        if (token == null || token.isBlank()) {
            throw new BadCredentialsException("Thieu JWT token");
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            throw new BadCredentialsException("Dinh dang JWT khong hop le");
        }
        String signingInput = parts[0] + "." + parts[1];
        byte[] expectedSig = sign(signingInput);
        byte[] providedSig;
        try {
            providedSig = B64_DEC.decode(parts[2]);
        } catch (IllegalArgumentException ex) {
            throw new BadCredentialsException("Chu ky JWT khong hop le");
        }
        if (!MessageDigest.isEqual(expectedSig, providedSig)) {
            throw new BadCredentialsException("Chu ky JWT khong khop");
        }

        JsonNode headerNode;
        JsonNode payloadNode;
        try {
            headerNode = OBJECT_MAPPER.readTree(B64_DEC.decode(parts[0]));
            payloadNode = OBJECT_MAPPER.readTree(B64_DEC.decode(parts[1]));
        } catch (Exception ex) {
            throw new BadCredentialsException("Payload JWT khong hop le");
        }

        if (headerNode == null || !headerNode.isObject() || payloadNode == null || !payloadNode.isObject()) {
            throw new BadCredentialsException("Cau truc JSON JWT khong hop le");
        }

        String alg = textOrNull(headerNode.get("alg"));
        if (!"HS256".equals(alg)) {
            throw new BadCredentialsException("Thuat toan JWT khong duoc ho tro");
        }

        Long expSec = longOrNull(payloadNode.get("exp"));
        if (expSec == null) {
            throw new BadCredentialsException("JWT khong chua thoi han exp hop le");
        }
        if (!allowExpired && Instant.now().getEpochSecond() >= expSec) {
            throw new JwtExpiredException("JWT token da het han");
        }

        Long userId = longOrNull(payloadNode.get("userId"));
        if (userId == null) {
            String sub = textOrNull(payloadNode.get("sub"));
            if (sub != null && sub.matches("\\d+")) {
                userId = Long.parseLong(sub);
            }
        }
        if (userId == null || userId <= 0) {
            throw new BadCredentialsException("JWT khong chua userId hop le");
        }
        String username = textOrNull(payloadNode.get("username"));
        String role = textOrNull(payloadNode.get("role"));
        String jti = textOrNull(payloadNode.get("jti"));

        AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(
                userId,
                username != null ? username : "",
                role != null && !role.isBlank() ? role.trim().toUpperCase(Locale.ROOT) : "USER"
        );
        return new ParsedJwtToken(principal, jti, Instant.ofEpochSecond(expSec));
    }

    private byte[] sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALG);
            mac.init(new SecretKeySpec(signingKey, HMAC_ALG));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Khong the ky HS256 JWT", ex);
        }
    }

    private static byte[] deriveKey(String configuredSecret) {
        if (configuredSecret == null || configuredSecret.isBlank()) {
            byte[] ephemeral = new byte[32];
            new SecureRandom().nextBytes(ephemeral);
            return ephemeral;
        }
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return sha256.digest(configuredSecret.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Khong the khoi tao JWT key", ex);
        }
    }

    private static String textOrNull(JsonNode node) {
        return node != null && node.isString() ? node.asString() : null;
    }

    private static Long longOrNull(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isIntegralNumber()) {
            return node.asLong();
        }
        if (node.isString()) {
            String s = node.asString();
            if (s != null && s.matches("-?\\d+")) {
                return Long.parseLong(s);
            }
        }
        return null;
    }
}
