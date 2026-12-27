package com.fooddelivery.controller;

import com.fooddelivery.model.User;
import com.fooddelivery.dto.SavedAddressRequest;
import com.fooddelivery.dto.SavedAddressResponse;
import com.fooddelivery.dto.UserUpdateResponse;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.security.JwtTokenProvider;
import com.fooddelivery.service.AuthService;
import com.fooddelivery.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
@CrossOrigin(origins = "*")
public class UserController {
    private final UserRepository userRepository;
    private final UserService userService;
    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;

    @Autowired
    public UserController(UserRepository userRepository, UserService userService, AuthService authService,
                          JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @GetMapping
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {
        return userService.getUserById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody User user,
                                        @AuthenticationPrincipal UserDetails currentUser) {
        User account = currentAccount(currentUser);
        if (account == null) return ResponseEntity.status(401).build();
        if (!account.getId().equals(id)) return ResponseEntity.status(403).build();
        try {
            User updated = userService.updateUser(id, user);
            String token = jwtTokenProvider.generateTokenForUsername(updated.getEmail());
            return ResponseEntity.ok(new UserUpdateResponse(updated, token));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}/addresses")
    public ResponseEntity<?> getSavedAddresses(@PathVariable Long id,
                                               @AuthenticationPrincipal UserDetails currentUser) {
        User account = currentAccount(currentUser);
        if (account == null) return ResponseEntity.status(401).build();
        if (!account.getId().equals(id)) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(userService.getSavedAddresses(id));
    }

    @PostMapping("/{id}/addresses/import")
    public ResponseEntity<?> importSavedAddresses(@PathVariable Long id,
            @AuthenticationPrincipal UserDetails currentUser,
            @RequestBody List<@Valid SavedAddressRequest> addresses) {
        User account = currentAccount(currentUser);
        if (account == null) return ResponseEntity.status(401).build();
        if (!account.getId().equals(id)) return ResponseEntity.status(403).build();
        try {
            return ResponseEntity.ok(userService.importSavedAddresses(id, addresses));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
        }
    }

    @PutMapping("/{id}/addresses")
    public ResponseEntity<?> replaceSavedAddresses(@PathVariable Long id,
            @AuthenticationPrincipal UserDetails currentUser,
            @RequestBody List<@Valid SavedAddressRequest> addresses) {
        User account = currentAccount(currentUser);
        if (account == null) return ResponseEntity.status(401).build();
        if (!account.getId().equals(id)) return ResponseEntity.status(403).build();
        try {
            List<SavedAddressResponse> updated = userService.replaceSavedAddresses(id, addresses);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id,
                                           @AuthenticationPrincipal UserDetails currentUser,
                                           @Valid @RequestBody DeleteAccountRequest request) {
        if (currentUser == null) return ResponseEntity.status(401).build();
        User account = userService.getUserByEmail(currentUser.getUsername()).orElse(null);
        if (account == null) return ResponseEntity.notFound().build();
        if (!account.getId().equals(id)) return ResponseEntity.status(403).build();
        authService.deleteAccount(currentUser.getUsername(), request.password());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<User> toggleUserActive(@PathVariable Long id) {
        try {
            User updated = userService.toggleUserActive(id);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    private User currentAccount(UserDetails currentUser) {
        if (currentUser == null) return null;
        return userService.getUserByEmail(currentUser.getUsername()).orElse(null);
    }
}