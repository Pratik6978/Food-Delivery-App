package com.fooddelivery.security;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtTokenProviderTest {
    @Test
    void signsAndVerifiesTokensWithRenderGeneratedSecret() {
        JwtTokenProvider tokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(tokenProvider, "jwtSecret", "R".repeat(44));
        ReflectionTestUtils.setField(tokenProvider, "jwtExpirationInMs", 86_400_000L);

        String token = tokenProvider.generateTokenForUsername("customer@example.com");

        assertTrue(tokenProvider.validateToken(token));
        assertEquals("customer@example.com", tokenProvider.getUsernameFromToken(token));
    }
}
