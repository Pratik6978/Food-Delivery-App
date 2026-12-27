package com.fooddelivery.service;

import com.fooddelivery.model.*;
import com.fooddelivery.controller.CheckoutOrderRequest;
import com.fooddelivery.repository.OrderRepository;
import com.fooddelivery.repository.OrderItemRepository;
import com.fooddelivery.repository.UserRepository;
import com.fooddelivery.repository.RestaurantRepository;
import com.fooddelivery.repository.MenuRepository;
import com.fooddelivery.repository.DishRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final MenuRepository menuRepository;
    private final DishRepository dishRepository;

    @Autowired
    public OrderService(OrderRepository orderRepository, OrderItemRepository orderItemRepository,
                        UserRepository userRepository, RestaurantRepository restaurantRepository,
                        MenuRepository menuRepository, DishRepository dishRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.menuRepository = menuRepository;
        this.dishRepository = dishRepository;
    }

    public OrderItemRepository getOrderItemRepository() {
        return orderItemRepository;
    }

    public Order createOrder(Order order, List<OrderItem> items) {
        order.setStatus(OrderStatus.PLACED);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        order.setEtaMinutes(ThreadLocalRandom.current().nextInt(30, 61));
        
        Order savedOrder = orderRepository.save(order);
        
        for (OrderItem item : items) {
            item.setOrder(savedOrder);
            orderItemRepository.save(item);
        }
        log.info("Order created, orderId={} itemCount={}", savedOrder.getId(), items.size());
        
        return savedOrder;
    }

    @Transactional
    public Order createCheckoutOrder(CheckoutOrderRequest request) {
        User customer = userRepository.findById(request.customerId())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
        Restaurant restaurant = restaurantRepository.findById(request.restaurantId())
                .orElseThrow(() -> new RuntimeException("Restaurant not found"));

        Order order = new Order();
        order.setCustomer(customer);
        order.setRestaurant(restaurant);
        order.setDeliveryAddress(request.deliveryAddress());
        order.setDeliveryLatitude(request.deliveryLatitude());
        order.setDeliveryLongitude(request.deliveryLongitude());
        order.setStatus(OrderStatus.PLACED);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        order.setEtaMinutes(ThreadLocalRandom.current().nextInt(30, 61));

        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> items = new ArrayList<>();
        for (CheckoutOrderRequest.CheckoutItemRequest requestedItem : request.items()) {
            Dish dish = dishRepository.findById(requestedItem.dishId())
                    .orElseThrow(() -> new RuntimeException("Dish " + requestedItem.dishId() + " not found"));
            if (!Boolean.TRUE.equals(dish.isAvailable())) {
                throw new RuntimeException(dish.getName() + " is not available");
            }
            Menu menu = dish.getMenu();
            if (menu == null || menu.getRestaurant() == null || !restaurant.getId().equals(menu.getRestaurant().getId())) {
                throw new RuntimeException("All dishes must belong to the selected restaurant");
            }
            if (!Boolean.TRUE.equals(menu.isAvailable())) {
                throw new RuntimeException(menu.getName() + " is not available");
            }

            BigDecimal linePrice = dish.getPrice().multiply(BigDecimal.valueOf(requestedItem.quantity()));
            subtotal = subtotal.add(linePrice);
            OrderItem item = new OrderItem(menu, dish, requestedItem.quantity(), dish.getPrice());
            item.setOrder(order);
            items.add(item);
        }

        BigDecimal tax = subtotal.multiply(new BigDecimal("0.05")).setScale(2, java.math.RoundingMode.HALF_UP);
        BigDecimal deliveryFee = subtotal.compareTo(new BigDecimal("500.00")) >= 0
                ? BigDecimal.ZERO : new BigDecimal("30.00");
        BigDecimal platformFee = new BigDecimal("5.00");
        order.setSubtotal(subtotal.setScale(2, java.math.RoundingMode.HALF_UP));
        order.setTax(tax);
        order.setDeliveryFee(deliveryFee);
        order.setPlatformFee(platformFee);
        order.setTip(BigDecimal.ZERO);
        order.setDiscount(BigDecimal.ZERO);
        order.setTotal(subtotal.add(tax).add(deliveryFee).add(platformFee).setScale(2, java.math.RoundingMode.HALF_UP));

        Order savedOrder = orderRepository.save(order);
        for (OrderItem item : items) {
            item.setOrder(savedOrder);
            orderItemRepository.save(item);
        }
        log.info("Checkout order created, orderId={} customerId={} restaurantId={} itemCount={}",
                savedOrder.getId(), customer.getId(), restaurant.getId(), items.size());
        return savedOrder;
    }

    public List<Order> getOrdersByCustomer(Long customerId) {
        return orderRepository.findVisibleHistoryByCustomerId(customerId);
    }

    @Transactional
    public List<Long> clearOrderHistory(Long customerId) {
        List<Order> history = orderRepository.findVisibleHistoryByCustomerId(customerId);
        history.forEach(order -> order.setHiddenFromHistory(true));
        orderRepository.saveAll(history);
        log.info("Order history hidden, customerId={} orderCount={}", customerId, history.size());
        return history.stream().map(Order::getId).toList();
    }

    public List<Order> getOrdersByRestaurant(Long restaurantId) {
        return orderRepository.findByRestaurantId(restaurantId);
    }

    public Optional<Order> getOrderById(Long orderId) {
        return orderRepository.findById(orderId);
    }

    public List<Order> getActiveCourierOrders(Long courierUserId) {
        List<Order> orders = new ArrayList<>(orderRepository.findByStatusAndCourierUserIdIsNullOrderByUpdatedAtDesc(OrderStatus.READY)
                .stream()
                .filter(order -> order.getCourierName() == null || order.getCourierName().isBlank())
                .toList());
        orderRepository.findByCourierUserIdOrderByUpdatedAtDesc(courierUserId).stream()
                .filter(order -> order.getStatus() != OrderStatus.DELIVERED && order.getStatus() != OrderStatus.CANCELLED)
                .forEach(orders::add);
        return orders;
    }

    public List<Order> getActiveRestaurantOrders(String restaurantEmail) {
        return orderRepository.findByStatusInOrderByUpdatedAtDesc(List.of(
                OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING)).stream()
                .filter(order -> order.getRestaurant().getEmail() != null
                        && order.getRestaurant().getEmail().equalsIgnoreCase(restaurantEmail))
                .toList();
    }

    public boolean isRestaurantOwner(Long restaurantId, String email) {
        return restaurantRepository.findById(restaurantId)
                .map(restaurant -> restaurant.getEmail() != null && restaurant.getEmail().equalsIgnoreCase(email))
                .orElse(false);
    }

    @Transactional
    public Order assignCourier(Long orderId, Long courierUserId, String courierName) {
        Order order = orderRepository.findById(orderId).orElseThrow(() -> new RuntimeException("Order not found"));
        if (order.getStatus() != OrderStatus.READY) throw new IllegalStateException("Order is not ready for pickup");
        if (order.getCourierUserId() != null && !order.getCourierUserId().equals(courierUserId)) {
            throw new IllegalStateException("Order is assigned to another courier");
        }
        order.setCourierUserId(courierUserId);
        order.setCourierName(courierName);
        order.setUpdatedAt(LocalDateTime.now());
        Order assignedOrder = orderRepository.save(order);
        log.info("Courier assigned, orderId={} courierUserId={}", orderId, courierUserId);
        return assignedOrder;
    }

    @Transactional
    public Order updateCourierLocation(Long orderId, Long courierUserId, Double latitude, Double longitude) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        if (order.getStatus() == OrderStatus.DELIVERED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Delivery is no longer active");
        }
        if (order.getStatus() != OrderStatus.PICKED_UP && order.getStatus() != OrderStatus.IN_TRANSIT
                && order.getStatus() != OrderStatus.ARRIVED) {
            throw new IllegalStateException("Courier location is only accepted after pickup");
        }
        if (!courierUserId.equals(order.getCourierUserId())) throw new IllegalStateException("Order is assigned to another courier");
        order.setCourierLatitude(latitude);
        order.setCourierLongitude(longitude);
        order.setCourierLocationUpdatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        return orderRepository.save(order);
    }

    @Transactional
    public Order updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        OrderStatus current = order.getStatus();
        boolean valid = ((current == OrderStatus.PLACED || current == OrderStatus.ACCEPTED)
                && newStatus == OrderStatus.PREPARING)
                || (current == OrderStatus.PREPARING && newStatus == OrderStatus.READY)
                || (current == OrderStatus.READY && newStatus == OrderStatus.PICKED_UP)
                || (current == OrderStatus.PICKED_UP && newStatus == OrderStatus.IN_TRANSIT)
                || (current == OrderStatus.IN_TRANSIT && newStatus == OrderStatus.ARRIVED)
                || (current == OrderStatus.ARRIVED && newStatus == OrderStatus.DELIVERED);
        if (!valid) throw new IllegalStateException("Invalid delivery status transition");
        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        Order updatedOrder = orderRepository.save(order);
        log.info("Order status changed, orderId={} from={} to={}", orderId, current, newStatus);
        
        return updatedOrder;
    }

    public List<Order> getOrdersByStatus(OrderStatus status) {
        return orderRepository.findByStatus(status);
    }

    @Transactional
    public void advanceTimedOrders() {
        List<Order> activeOrders = orderRepository.findByStatusInOrderByUpdatedAtDesc(List.of(
                OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY,
                OrderStatus.PICKED_UP, OrderStatus.IN_TRANSIT, OrderStatus.ARRIVED));
        LocalDateTime now = LocalDateTime.now();
        for (Order order : activeOrders) {
            if (order.getCreatedAt() == null || order.getStatus() == null) {
                continue;
            }
            if (order.getEtaMinutes() == null || order.getEtaMinutes() < 30 || order.getEtaMinutes() > 60) {
                order.setEtaMinutes(ThreadLocalRandom.current().nextInt(30, 61));
            }
            int eta = order.getEtaMinutes();
            long elapsedSeconds = Math.max(0, java.time.Duration.between(order.getCreatedAt(), now).getSeconds());
            long etaSeconds = eta * 60L;
            OrderStatus due = elapsedSeconds >= etaSeconds ? OrderStatus.DELIVERED
                    : elapsedSeconds >= etaSeconds * 92 / 100 ? OrderStatus.ARRIVED
                    : elapsedSeconds >= etaSeconds * 55 / 100 ? OrderStatus.IN_TRANSIT
                    : elapsedSeconds >= etaSeconds * 48 / 100 ? OrderStatus.PICKED_UP
                    : elapsedSeconds >= etaSeconds * 40 / 100 ? OrderStatus.READY
                    : elapsedSeconds >= Math.max(60, etaSeconds * 12 / 100) ? OrderStatus.PREPARING
                    : OrderStatus.PLACED;

            boolean courierAssigned = order.getCourierUserId() != null
                    || (order.getCourierName() != null && !order.getCourierName().isBlank());
            boolean readyReached = statusRank(order.getStatus()) >= statusRank(OrderStatus.READY)
                    || statusRank(due) >= statusRank(OrderStatus.READY);
            if (!courierAssigned && readyReached) {
                assignScheduledCourier(order, now);
                courierAssigned = true;
                log.info("Scheduled delivery partner assigned, orderId={}", order.getId());
            }

            if (!courierAssigned && statusRank(due) > statusRank(OrderStatus.READY)) {
                due = OrderStatus.READY;
            }

            if (courierAssigned && statusRank(due) < statusRank(order.getStatus())) {
                continue;
            }
            if (statusRank(due) > statusRank(order.getStatus())) {
                OrderStatus previousStatus = order.getStatus();
                order.setStatus(due);
                order.setUpdatedAt(now);
                log.info("Order status advanced by schedule, orderId={} from={} to={}",
                        order.getId(), previousStatus, due);
            }
        }
    }

    private void assignScheduledCourier(Order order, LocalDateTime now) {
        User courier = userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER).orElse(null);
        if (courier == null) {
            order.setCourierName("Delivery Partner");
            order.setCourierUserId(null);
        } else {
            String name = ((courier.getFirstName() == null ? "" : courier.getFirstName()) + " "
                    + (courier.getLastName() == null ? "" : courier.getLastName())).trim();
            order.setCourierName(name.isBlank() ? "Delivery Partner" : name);
            order.setCourierUserId(courier.getId());
        }
        order.setCourierLocationUpdatedAt(null);
        order.setCourierLatitude(null);
        order.setCourierLongitude(null);
        order.setUpdatedAt(now);
    }

    private int statusRank(OrderStatus status) {
        return switch (status) {
            case PLACED -> 0;
            case ACCEPTED -> 0;
            case PREPARING -> 1;
            case READY -> 2;
            case PICKED_UP -> 3;
            case IN_TRANSIT -> 4;
            case ARRIVED -> 5;
            case DELIVERED -> 6;
            case CANCELLED -> 7;
        };
    }

    public BigDecimal calculateOrderTotal(BigDecimal subtotal, BigDecimal tax, BigDecimal tip, 
                                         BigDecimal deliveryFee, BigDecimal discount) {
        return subtotal.add(tax).add(tip).add(deliveryFee).subtract(discount);
    }

    public void cancelOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            log.info("Order cancellation was already applied, orderId={}", orderId);
            return;
        }
        if (order.getStatus() == OrderStatus.DELIVERED) {
            throw new IllegalStateException("This order can no longer be cancelled");
        }
        if (order.getStatus() == OrderStatus.PICKED_UP
                || order.getStatus() == OrderStatus.IN_TRANSIT
                || order.getStatus() == OrderStatus.ARRIVED) {
            throw new IllegalStateException("An order cannot be cancelled after pickup");
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        log.info("Order cancelled, orderId={}", orderId);
    }
}
