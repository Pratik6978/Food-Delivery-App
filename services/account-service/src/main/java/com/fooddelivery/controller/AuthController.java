package com.fooddelivery.controller;

import com.fooddelivery.model.User;
import com.fooddelivery.service.AuthService;
import com.fooddelivery.service.OtpService;
import com.fooddelivery.service.UserService;
import com.fooddelivery.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@CrossOrigin(origins = "*")
@Validated
public class AuthController {
    private final AuthService authService;
    private final OtpService otpService;
    private final UserService userService;
    private final JwtTokenProvider jwtTokenProvider;

    @Autowired
    public AuthController(AuthService authService, OtpService otpService, UserService userService,
                          JwtTokenProvider jwtTokenProvider) {
        this.authService = authService;
        this.otpService = otpService;
        this.userService = userService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(@RequestBody Map<String, String> credentials) {
        String identifier = credentials.getOrDefault("identifier", credentials.get("email"));
        String password = credentials.get("password");
        
        Map<String, String> token = authService.login(identifier, password);
        return ResponseEntity.ok(token);
    }

    @PostMapping("/otp/request")
    public ResponseEntity<OtpChallengeResponse> requestOtp(@Valid @RequestBody OtpRequest request) {
        return ResponseEntity.ok(otpService.requestOtp(request));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<Map<String, String>> verifyOtp(@Valid @RequestBody OtpVerificationRequest request) {
        return ResponseEntity.ok(otpService.verifyOtp(request));
    }

    @PostMapping("/password/forgot/request")
    public ResponseEntity<OtpChallengeResponse> requestPasswordResetOtp(@Valid @RequestBody OtpRequest request) {
        return ResponseEntity.ok(otpService.requestPasswordResetOtp(request));
    }

    @PostMapping("/password/forgot/reset")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody PasswordResetCompletionRequest request) {
        otpService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register")
    public ResponseEntity<User> register(@RequestBody User user) {
        try {
            User registered = userService.registerUser(user);
            return ResponseEntity.ok(registered);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/register/restaurant")
    public ResponseEntity<User> registerRestaurantAdmin(@RequestBody User user) {
        try {
            User registered = userService.registerRestaurantAdmin(user);
            return ResponseEntity.ok(registered);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/me")
    public ResponseEntity<User> getCurrentUser(@RequestHeader("Authorization") String authHeader) {
        String token = authHeader.substring(7);
        String email = extractEmailFromToken(token);
        
        return userService.getCurrentUser(email)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private String extractEmailFromToken(String token) {
        return jwtTokenProvider.getUsernameFromToken(token);
    }
}
