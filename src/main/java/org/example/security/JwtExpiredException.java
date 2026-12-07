package org.example.security;

import org.springframework.security.authentication.BadCredentialsException;

/**
 * Distinct AuthenticationException raised when a JWT has a valid HS256 signature
 * and well-formed payload, but its expiration timestamp ({@code exp}) has passed.
 */
public class JwtExpiredException extends BadCredentialsException {

    public JwtExpiredException(String msg) {
        super(msg);
    }
}
