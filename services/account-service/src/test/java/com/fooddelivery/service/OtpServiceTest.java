package com.fooddelivery.service;

import com.fooddelivery.controller.OtpRequest;
import com.fooddelivery.controller.OtpVerificationRequest;
import com.fooddelivery.controller.PasswordResetCompletionRequest;
import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class OtpServiceTest {
    private UserRepository userRepository;
    private JwtTokenProvider jwtTokenProvider;
    private OtpDeliveryService otpDeliveryService;
    private OtpService otpService;
    private User user;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        jwtTokenProvider = mock(JwtTokenProvider.class);
        otpDeliveryService = mock(OtpDeliveryService.class);
        otpService = new OtpService(
                userRepository, new BCryptPasswordEncoder(), jwtTokenProvider, otpDeliveryService, false);

        user = new User();
        user.setId(42L);
        user.setEmail("customer@example.com");
        user.setPhone("+15551234567");
        user.setActive(true);
    }

    @Test
    void verifiesEmailCodeAndAllowsItOnlyOnce() {
        when(userRepository.findByEmailIgnoreCase("customer@example.com")).thenReturn(Optional.of(user));
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(jwtTokenProvider.generateTokenForUsername(user.getEmail())).thenReturn("signed-token");

        var challenge = otpService.requestOtp(new OtpRequest(user.getEmail(), "EMAIL"));
        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(otpDeliveryService).deliver(eq("EMAIL"), eq(user.getEmail()), codeCaptor.capture());
        String deliveredCode = codeCaptor.getValue();
        assertTrue(deliveredCode.matches("\\d{6}"));

        assertEquals("signed-token", otpService.verifyOtp(
                new OtpVerificationRequest(challenge.challengeId(), deliveredCode)).get("token"));
        assertThrows(ResponseStatusException.class, () -> otpService.verifyOtp(
                new OtpVerificationRequest(challenge.challengeId(), deliveredCode)));
    }

    @Test
    void returnsLocalDemoCodeWithoutSendingAnOtp() {
        OtpService demoOtpService = new OtpService(
                userRepository, new BCryptPasswordEncoder(), jwtTokenProvider, otpDeliveryService, true);
        when(userRepository.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(jwtTokenProvider.generateTokenForUsername(user.getEmail())).thenReturn("signed-token");

        var challenge = demoOtpService.requestOtp(new OtpRequest(user.getEmail(), "EMAIL"));

        assertTrue(challenge.demoCode().matches("\\d{6}"));
        assertTrue(challenge.message().contains("Local demo only"));
        verify(otpDeliveryService, never()).ensureConfigured(anyString());
        verify(otpDeliveryService, never()).deliver(anyString(), anyString(), anyString());
        assertEquals("signed-token", demoOtpService.verifyOtp(
                new OtpVerificationRequest(challenge.challengeId(), challenge.demoCode())).get("token"));
    }

    @Test
    void resetsPasswordWithResetOtpWithoutUsingItForLogin() {
        OtpService demoOtpService = new OtpService(
                userRepository, new BCryptPasswordEncoder(), jwtTokenProvider, otpDeliveryService, true);
        when(userRepository.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));

        var challenge = demoOtpService.requestPasswordResetOtp(new OtpRequest(user.getEmail(), "EMAIL"));
        assertThrows(ResponseStatusException.class, () -> demoOtpService.verifyOtp(
                new OtpVerificationRequest(challenge.challengeId(), challenge.demoCode())));

        demoOtpService.resetPassword(new PasswordResetCompletionRequest(
                challenge.challengeId(), challenge.demoCode(), "updated-password"));

        assertTrue(new BCryptPasswordEncoder().matches("updated-password", user.getPassword()));
        verify(userRepository).save(user);
        verify(jwtTokenProvider, never()).generateTokenForUsername(anyString());
        verify(otpDeliveryService, never()).deliver(anyString(), anyString(), anyString());
    }

    @Test
    void unknownAccountDoesNotReceiveAnOtp() {
        when(userRepository.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());

        var challenge = otpService.requestOtp(new OtpRequest("unknown@example.com", "EMAIL"));
        assertTrue(challenge.message().contains("If an account matches"));
        verify(otpDeliveryService, never()).deliver(anyString(), anyString(), anyString());
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> otpService.verifyOtp(new OtpVerificationRequest(challenge.challengeId(), "123456")));
        assertEquals(401, exception.getStatusCode().value());
        verify(jwtTokenProvider, never()).generateTokenForUsername(anyString());
    }

    @Test
    void rejectsRepeatedOtpRequestsDuringCooldown() {
        when(userRepository.findByEmailIgnoreCase("customer@example.com")).thenReturn(Optional.of(user));
        otpService.requestOtp(new OtpRequest(user.getEmail(), "EMAIL"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> otpService.requestOtp(new OtpRequest(user.getEmail(), "EMAIL")));
        assertEquals(429, exception.getStatusCode().value());
    }

    @Test
    void refusesOtpWhenEmailProviderIsNotConfigured() {
        doThrow(new ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE))
                .when(otpDeliveryService).ensureConfigured("EMAIL");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> otpService.requestOtp(new OtpRequest(user.getEmail(), "EMAIL")));
        assertEquals(503, exception.getStatusCode().value());
        verify(otpDeliveryService, never()).deliver(anyString(), anyString(), anyString());
    }

    @Test
    void sendsMobileOtpToNormalizedInternationalNumber() {
        String formattedPhone = "+1 (555) 123-4567";
        when(userRepository.findByPhone(formattedPhone)).thenReturn(Optional.empty());
        when(userRepository.findByPhone(user.getPhone())).thenReturn(Optional.of(user));

        otpService.requestOtp(new OtpRequest(formattedPhone, "MOBILE"));

        verify(otpDeliveryService).ensureConfigured("MOBILE");
        verify(otpDeliveryService).deliver(
                eq("MOBILE"), eq(user.getPhone()), org.mockito.ArgumentMatchers.matches("\\d{6}"));
    }
}
