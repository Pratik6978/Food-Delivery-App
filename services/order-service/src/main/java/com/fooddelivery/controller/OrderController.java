package com.fooddelivery.controller;

import com.fooddelivery.model.Order;
import com.fooddelivery.model.OrderItem;
import com.fooddelivery.model.OrderStatus;
import com.fooddelivery.model.User;
import com.fooddelivery.model.UserRole;
import com.fooddelivery.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.beans.factory.annotation.Value;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/orders")
@CrossOrigin(origins = "*")
public class OrderController {
    private final OrderService orderService;
    private final RestClient accountClient;

    @Autowired
    public OrderController(OrderService orderService, RestClient.Builder restClientBuilder,
                           @Value("${account.service.url:http://localhost:8082}") String accountServiceUrl) {
        this.orderService = orderService;
        this.accountClient = restClientBuilder.baseUrl(accountServiceUrl).build();
    }

    @PostMapping
    public ResponseEntity<Order> createOrder(@RequestBody Order order) {
        Order created = orderService.createOrder(order, new ArrayList<>());
        return ResponseEntity.ok(created);
    }

    @PostMapping("/checkout")
    public ResponseEntity<?> createCheckoutOrder(@Valid @RequestBody CheckoutOrderRequest request,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!user.getId().equals(request.customerId())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            Order order = orderService.createCheckoutOrder(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(new OrderReceipt(
                    order.getId(), order.getStatus(), order.getSubtotal(), order.getTax(),
                    order.getDeliveryFee(), order.getPlatformFee(), order.getTotal(),
                    order.getEtaMinutes(), order.getCreatedAt()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{orderId}/items")
    public ResponseEntity<OrderItem> addOrderItem(@PathVariable Long orderId, @RequestBody OrderItem item) {
        Order order = orderService.getOrderById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        
        item.setOrder(order);
        OrderItem created = orderService.getOrderItemRepository().save(item);
        return ResponseEntity.ok(created);
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getOrdersByCustomer(@PathVariable Long customerId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!user.getId().equals(customerId)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.getOrdersByCustomer(customerId));
    }

    @PostMapping("/customer/history/clear")
    public ResponseEntity<?> clearCustomerOrderHistory(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.CUSTOMER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.clearOrderHistory(user.getId()));
    }

    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<?> getOrdersByRestaurant(@PathVariable Long restaurantId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.RESTAURANT_ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        if (!orderService.isRestaurantOwner(restaurantId, user.getEmail())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.getOrdersByRestaurant(restaurantId));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<?> getOrderById(@PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return orderService.getOrderById(orderId).<ResponseEntity<?>>map(order -> {
            boolean ownsOrder = order.getCustomer().getId().equals(user.getId());
            boolean assignedCourier = user.getRole() == UserRole.COURIER && user.getId().equals(order.getCourierUserId());
            if (!ownsOrder && !assignedCourier) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            return ResponseEntity.ok(order);
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/courier/active")
    public ResponseEntity<?> getActiveCourierOrders(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.COURIER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.getActiveCourierOrders(user.getId()).stream().map(this::trackingView).toList());
    }

    @PostMapping("/{orderId}/accept")
    public ResponseEntity<?> acceptCourierOrder(@PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.COURIER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            return ResponseEntity.ok(trackingView(orderService.assignCourier(
                    orderId, user.getId(), user.getFirstName() + " " + user.getLastName())));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/restaurant/active")
    public ResponseEntity<?> getActiveRestaurantOrders(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.RESTAURANT_ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.getActiveRestaurantOrders(user.getEmail()).stream().map(this::trackingView).toList());
    }

    @GetMapping("/{orderId}/tracking")
    public ResponseEntity<?> getTracking(@PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return orderService.getOrderById(orderId).<ResponseEntity<?>>map(order -> {
            boolean ownsOrder = order.getCustomer().getEmail().equalsIgnoreCase(user.getEmail());
            boolean assignedCourier = user.getRole() == UserRole.COURIER && user.getId().equals(order.getCourierUserId());
            if (!ownsOrder && !assignedCourier) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.ok(trackingView(order));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{orderId}/courier-location")
    public ResponseEntity<?> updateCourierLocation(@PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @Valid @RequestBody CourierLocationRequest request) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (user.getRole() != UserRole.COURIER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            return ResponseEntity.ok(trackingView(orderService.updateCourierLocation(
                    orderId, user.getId(), request.latitude(), request.longitude())));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    private User authenticatedUser(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        try {
            return accountClient.get().uri("/api/v1/auth/me")
                    .header(HttpHeaders.AUTHORIZATION, authorization)
                    .retrieve().body(User.class);
        } catch (RestClientException | IllegalArgumentException e) {
            return null;
        }
    }

    private OrderTrackingView trackingView(Order order) {
        return new OrderTrackingView(order.getId(), order.getStatus(), order.getRestaurant().getId(),
                order.getRestaurant().getName(), order.getRestaurant().getAddress(),
                order.getRestaurant().getLatitude(), order.getRestaurant().getLongitude(),
                order.getDeliveryAddress(), order.getDeliveryLatitude(), order.getDeliveryLongitude(),
                order.getTotal(), order.getCreatedAt(), order.getUpdatedAt(),
                order.getEtaMinutes(), order.getCreatedAt().plusMinutes(order.getEtaMinutes() == null ? 45 : order.getEtaMinutes()),
                order.getCourierName(), order.getCourierUserId() != null
                        || (order.getCourierName() != null && !order.getCourierName().isBlank()),
                order.getCourierLatitude(), order.getCourierLongitude(),
                order.getCourierLocationUpdatedAt());
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<Order> updateOrderStatus(@PathVariable Long orderId, @RequestBody Map<String, String> statusUpdate,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            String status = statusUpdate.get("status");
            OrderStatus newStatus = OrderStatus.valueOf(status);
            boolean restaurantUpdate = newStatus == OrderStatus.PREPARING || newStatus == OrderStatus.READY;
            boolean courierUpdate = newStatus == OrderStatus.PICKED_UP || newStatus == OrderStatus.IN_TRANSIT
                    || newStatus == OrderStatus.ARRIVED || newStatus == OrderStatus.DELIVERED;
            if (restaurantUpdate && user.getRole() != UserRole.RESTAURANT_ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            if (courierUpdate && user.getRole() != UserRole.COURIER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            if (!restaurantUpdate && !courierUpdate) return ResponseEntity.badRequest().build();
            if (restaurantUpdate) {
                Order order = orderService.getOrderById(orderId).orElseThrow(() -> new RuntimeException("Order not found"));
                if (!orderService.isRestaurantOwner(order.getRestaurant().getId(), user.getEmail())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            if (newStatus == OrderStatus.PICKED_UP) {
                orderService.assignCourier(orderId, user.getId(), user.getFirstName() + " " + user.getLastName());
            } else if (courierUpdate) {
                Order order = orderService.getOrderById(orderId).orElseThrow(() -> new RuntimeException("Order not found"));
                if (!user.getId().equals(order.getCourierUserId())) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            
            Order updated = orderService.updateOrderStatus(orderId, newStatus);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<?> getOrdersByStatus(@PathVariable String status,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            OrderStatus orderStatus = OrderStatus.valueOf(status);
            boolean restaurantStatus = orderStatus == OrderStatus.PLACED || orderStatus == OrderStatus.PREPARING || orderStatus == OrderStatus.READY;
            if (restaurantStatus && user.getRole() != UserRole.RESTAURANT_ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            if (!restaurantStatus && user.getRole() != UserRole.COURIER) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            List<Order> orders = orderService.getOrdersByStatus(orderStatus).stream().filter(order ->
                    user.getRole() == UserRole.COURIER
                            ? user.getId().equals(order.getCourierUserId()) || (orderStatus == OrderStatus.READY && order.getCourierUserId() == null)
                            : orderService.isRestaurantOwner(order.getRestaurant().getId(), user.getEmail()))
                    .toList();
            return ResponseEntity.ok(orders.stream().map(this::trackingView).toList());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<?> cancelOrder(@PathVariable Long orderId,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        User user = authenticatedUser(authorization);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new RuntimeException("Order not found"));
            if (!order.getCustomer().getId().equals(user.getId()) && user.getRole() != UserRole.RESTAURANT_ADMIN) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            orderService.cancelOrder(orderId);
            return ResponseEntity.ok(orderService.getOrderById(orderId).orElseThrow());
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
}
