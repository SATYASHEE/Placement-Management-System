
package com.placement.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration-ms:86400000}")
    private long expiration;

    // Generate the secret key
    private SecretKey key() {

        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                "JWT_SECRET is missing."
            );
        }

        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);

        if (keyBytes.length < 32) {
            throw new IllegalStateException(
                "JWT_SECRET must be set to at least 32 characters."
            );
        }

        return Keys.hmacShaKeyFor(keyBytes);
    }

    // Generate JWT token
    public String generate(String email, String role) {

        long now = System.currentTimeMillis();

        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(new Date(now))
                .expiration(new Date(now + expiration))
                .signWith(key())
                .compact();
    }

    // Extract email from JWT token
    public String subject(String token) {

        return Jwts.parser()
                .verifyWith(key())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }
}
