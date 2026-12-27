package com.fooddelivery.cart.controller;

import com.fooddelivery.cart.dto.CartItemRequest;
import com.fooddelivery.cart.dto.CartItemResponse;
import com.fooddelivery.cart.service.CustomerCartService;
import com.fooddelivery.model.User;
import com.fooddelivery.model.UserRole;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

@RestController
@RequestMapping("/api/v1/cart")
@CrossOrigin(origins = "*")
public class CustomerCartController {
    private final CustomerCartService cartService;
    private final RestClient accountClient;

    public CustomerCartController(CustomerCartService cartService, RestClient.Builder restClientBuilder,
                                  @Value("${account.service.url:http://localhost:8082}") String accountServiceUrl) {
        this.cartService = cartService;
        this.accountClient = restClientBuilder.clone().baseUrl(accountServiceUrl).build();
    }

    @GetMapping
    public ResponseEntity<?> getCart(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedCustomer(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.CUSTOMER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(cartService.getCart(user.getId()));
    }

    @PutMapping
    public ResponseEntity<?> replaceCart(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @Valid @RequestBody List<@Valid CartItemRequest> items) {
        User user = authenticatedCustomer(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.CUSTOMER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            List<CartItemResponse> saved = cartService.replaceCart(user.getId(), items);
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(exception.getMessage());
        }
    }

    private User authenticatedCustomer(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        try {
            return accountClient.get().uri("/api/v1/auth/me")
                    .header(HttpHeaders.AUTHORIZATION, authorization)
                    .retrieve().body(User.class);
        } catch (RestClientException | IllegalArgumentException exception) {
            return null;
        }
    }
}
