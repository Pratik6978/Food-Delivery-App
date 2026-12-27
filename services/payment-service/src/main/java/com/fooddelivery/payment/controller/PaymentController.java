package com.fooddelivery.payment.controller;

import com.fooddelivery.payment.dto.CreatePaymentRequest;
import com.fooddelivery.payment.dto.RefundReceipt;
import com.fooddelivery.payment.dto.WalletSummary;
import com.fooddelivery.payment.model.Payment;
import com.fooddelivery.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@CrossOrigin(origins = "*")
public class PaymentController {
    private final PaymentService paymentService;
    private final RestClient accountClient;
    private final RestClient orderClient;

    public PaymentController(PaymentService paymentService, RestClient.Builder restClientBuilder,
                             @Value("${account.service.url:http://localhost:8082}") String accountServiceUrl,
                             @Value("${order.service.url:http://localhost:8083}") String orderServiceUrl) {
        this.paymentService = paymentService;
        this.accountClient = restClientBuilder.clone().baseUrl(accountServiceUrl).build();
        this.orderClient = restClientBuilder.clone().baseUrl(orderServiceUrl).build();
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody CreatePaymentRequest request,
                                    @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        if ("WALLET".equals(request.method())) {
            AuthenticatedUser user = authenticatedUser(authorization);
            if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            if (!"CUSTOMER".equals(user.role()) || !user.id().equals(request.customerId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.create(request));
        } catch (IllegalStateException | IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{paymentId}/complete-demo")
    public ResponseEntity<?> completeDemoPayment(@PathVariable Long paymentId) {
        try {
            return ResponseEntity.ok(paymentService.completeDemoPayment(paymentId));
        } catch (PaymentService.PaymentNotFoundException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<Payment> getPayment(@PathVariable Long paymentId) {
        try {
            return ResponseEntity.ok(paymentService.getPayment(paymentId));
        } catch (PaymentService.PaymentNotFoundException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/order/{orderId}")
    public List<Payment> getByOrder(@PathVariable Long orderId) {
        return paymentService.getByOrder(orderId);
    }

    @GetMapping("/customer/{customerId}")
    public List<Payment> getByCustomer(@PathVariable Long customerId) {
        return paymentService.getByCustomer(customerId);
    }

    @GetMapping("/wallet/{customerId}")
    public ResponseEntity<?> getWallet(@PathVariable Long customerId,
                                       @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        AuthenticatedUser user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!"CUSTOMER".equals(user.role()) || !user.id().equals(customerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(paymentService.getWallet(customerId));
    }

    @PostMapping("/order/{orderId}/refund-to-wallet")
    public ResponseEntity<?> refundOrderToWallet(
            @PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        AuthenticatedUser user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!"CUSTOMER".equals(user.role())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        try {
            OrderStatusResponse order = orderClient.get()
                    .uri("/api/v1/orders/{orderId}/tracking", orderId)
                    .header(HttpHeaders.AUTHORIZATION, authorization)
                    .retrieve()
                    .body(OrderStatusResponse.class);
            if (order == null || !"CANCELLED".equals(order.status())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "Only cancelled orders can be refunded"));
            }
            RefundReceipt receipt = paymentService.refundOrderToWallet(orderId, user.id());
            return ResponseEntity.ok(receipt);
        } catch (HttpClientErrorException.Forbidden e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (HttpClientErrorException.NotFound e) {
            return ResponseEntity.notFound().build();
        } catch (RestClientException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", "Could not verify the cancelled order"));
        }
    }

    private AuthenticatedUser authenticatedUser(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        try {
            return accountClient.get().uri("/api/v1/auth/me")
                    .header(HttpHeaders.AUTHORIZATION, authorization)
                    .retrieve().body(AuthenticatedUser.class);
        } catch (RestClientException | IllegalArgumentException e) {
            return null;
        }
    }

    private record AuthenticatedUser(Long id, String role) {}
    private record OrderStatusResponse(Long id, String status) {}
}
