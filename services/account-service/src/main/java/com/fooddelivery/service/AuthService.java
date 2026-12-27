package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Locale;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final UserService userService;

    @Autowired
    public AuthService(AuthenticationManager authenticationManager, JwtTokenProvider jwtTokenProvider,
                       UserRepository userRepository, UserService userService) {
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    public Map<String, String> login(String identifier, String password) {
        User user = findUser(identifier)
                .filter(account -> Boolean.TRUE.equals(account.isActive()))
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), password));
        
        String token = jwtTokenProvider.generateToken(authentication);
        log.info("User authenticated successfully, userId={}", user.getId());
        
        Map<String, String> response = new HashMap<>();
        response.put("token", token);
        response.put("message", "Login successful");
        
        return response;
    }

    public void deleteAccount(String email, String password) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .filter(account -> Boolean.TRUE.equals(account.isActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found."));
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(user.getEmail(), password));
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Current password is incorrect.", exception);
        }
        userService.anonymizeAccount(user);
    }

    private Optional<User> findUser(String identifier) {
        if (identifier == null || identifier.isBlank()) return Optional.empty();
        String trimmed = identifier.trim();
        if (trimmed.contains("@")) {
            return userRepository.findByEmailIgnoreCase(trimmed.toLowerCase(Locale.ROOT));
        }
        return userRepository.findByPhone(trimmed)
                .or(() -> userRepository.findByPhone(trimmed.replaceAll("[\\s()-]", "")));
    }

    public Optional<User> getCurrentUser(String email) {
        return userRepository.findByEmail(email);
    }

    public boolean logout(String token) {
        return true;
    }
}