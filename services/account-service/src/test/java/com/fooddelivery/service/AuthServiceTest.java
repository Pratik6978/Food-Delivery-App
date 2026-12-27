package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {
    @Test
    void passwordLoginResolvesMobileNumberToAccountEmail() {
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
        JwtTokenProvider jwtTokenProvider = mock(JwtTokenProvider.class);
        UserRepository userRepository = mock(UserRepository.class);
        UserService userService = mock(UserService.class);
        AuthService authService = new AuthService(
                authenticationManager, jwtTokenProvider, userRepository, userService);

        User user = new User();
        user.setEmail("customer@example.com");
        user.setPhone("+15551234567");
        user.setActive(true);
        when(userRepository.findByPhone(user.getPhone())).thenReturn(Optional.of(user));
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtTokenProvider.generateToken(any(Authentication.class))).thenReturn("signed-token");

        assertEquals("signed-token", authService.login(user.getPhone(), "password").get("token"));

        var authenticationCaptor = org.mockito.ArgumentCaptor.forClass(Authentication.class);
        verify(authenticationManager).authenticate(authenticationCaptor.capture());
        assertEquals(user.getEmail(), authenticationCaptor.getValue().getPrincipal());
    }

    @Test
    void accountDeletionVerifiesPasswordBeforeAnonymizing() {
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
        JwtTokenProvider jwtTokenProvider = mock(JwtTokenProvider.class);
        UserRepository userRepository = mock(UserRepository.class);
        UserService userService = mock(UserService.class);
        AuthService authService = new AuthService(
                authenticationManager, jwtTokenProvider, userRepository, userService);
        User user = new User();
        user.setId(8L);
        user.setEmail("customer@example.com");
        user.setActive(true);
        when(userRepository.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        authService.deleteAccount(user.getEmail(), "correct-password");

        verify(userService).anonymizeAccount(user);
    }

    @Test
    void accountDeletionRejectsAnIncorrectPassword() {
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
        JwtTokenProvider jwtTokenProvider = mock(JwtTokenProvider.class);
        UserRepository userRepository = mock(UserRepository.class);
        UserService userService = mock(UserService.class);
        AuthService authService = new AuthService(
                authenticationManager, jwtTokenProvider, userRepository, userService);
        User user = new User();
        user.setEmail("customer@example.com");
        user.setActive(true);
        when(userRepository.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("Invalid password"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> authService.deleteAccount(user.getEmail(), "wrong-password"));

        assertEquals(401, exception.getStatusCode().value());
        verify(userService, never()).anonymizeAccount(any(User.class));
    }
}
