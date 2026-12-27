package com.fooddelivery.service;

import com.fooddelivery.model.Order;
import com.fooddelivery.model.OrderStatus;
import com.fooddelivery.model.User;
import com.fooddelivery.model.UserRole;
import com.fooddelivery.repository.DishRepository;
import com.fooddelivery.repository.MenuRepository;
import com.fooddelivery.repository.OrderItemRepository;
import com.fooddelivery.repository.OrderRepository;
import com.fooddelivery.repository.RestaurantRepository;
import com.fooddelivery.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock private OrderRepository orderRepository;
    @Mock private OrderItemRepository orderItemRepository;
    @Mock private UserRepository userRepository;
    @Mock private RestaurantRepository restaurantRepository;
    @Mock private MenuRepository menuRepository;
    @Mock private DishRepository dishRepository;

    private OrderService orderService;
    private User courier;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(orderRepository, orderItemRepository, userRepository,
                restaurantRepository, menuRepository, dishRepository);
        courier = new User();
        courier.setId(42L);
        courier.setFirstName("Casey");
        courier.setLastName("Rider");
        courier.setRole(UserRole.COURIER);
        courier.setActive(true);
    }

    @Test
    void assignsCourierAndMovesReadyOrderToTransitBasedOnElapsedEta() {
        Order order = readyOrder(LocalDateTime.now().minusMinutes(20));
        when(orderRepository.findByStatusInOrderByUpdatedAtDesc(anyList())).thenReturn(List.of(order));
        when(userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER))
                .thenReturn(Optional.of(courier));

        orderService.advanceTimedOrders();

        assertThat(order.getCourierUserId()).isEqualTo(42L);
        assertThat(order.getCourierName()).isEqualTo("Casey Rider");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.IN_TRANSIT);
    }

    @Test
    void marksOverdueReadyOrderDeliveredAfterAssigningCourier() {
        Order order = readyOrder(LocalDateTime.now().minusMinutes(35));
        when(orderRepository.findByStatusInOrderByUpdatedAtDesc(anyList())).thenReturn(List.of(order));
        when(userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER))
                .thenReturn(Optional.of(courier));

        orderService.advanceTimedOrders();

        assertThat(order.getCourierName()).isEqualTo("Casey Rider");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void deliversPlacedOrderAsSoonAsIts34MinuteEtaHasPassed() {
        Order order = new Order();
        order.setStatus(OrderStatus.PLACED);
        order.setEtaMinutes(34);
        order.setCreatedAt(LocalDateTime.now().minusSeconds(34 * 60L + 1));
        when(orderRepository.findByStatusInOrderByUpdatedAtDesc(anyList())).thenReturn(List.of(order));
        when(userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER))
                .thenReturn(Optional.empty());

        orderService.advanceTimedOrders();

        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void doesNotDeliverUntilIts34MinuteEtaHasPassed() {
        Order order = new Order();
        order.setStatus(OrderStatus.PLACED);
        order.setEtaMinutes(34);
        order.setCreatedAt(LocalDateTime.now().minusSeconds(34 * 60L - 1));
        when(orderRepository.findByStatusInOrderByUpdatedAtDesc(anyList())).thenReturn(List.of(order));
        when(userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER))
                .thenReturn(Optional.empty());

        orderService.advanceTimedOrders();

        assertThat(order.getStatus()).isEqualTo(OrderStatus.ARRIVED);
        assertThat(order.getStatus()).isNotEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void skipsLegacyOrdersWithoutCreationTimeAndStillAdvancesOtherOrders() {
        Order missingCreationTime = new Order();
        missingCreationTime.setStatus(OrderStatus.PLACED);
        Order overdueOrder = readyOrder(LocalDateTime.now().minusMinutes(35));
        when(orderRepository.findByStatusInOrderByUpdatedAtDesc(anyList()))
                .thenReturn(List.of(missingCreationTime, overdueOrder));
        when(userRepository.findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole.COURIER))
                .thenReturn(Optional.empty());

        orderService.advanceTimedOrders();

        assertThat(missingCreationTime.getStatus()).isEqualTo(OrderStatus.PLACED);
        assertThat(overdueOrder.getCourierName()).isEqualTo("Delivery Partner");
        assertThat(overdueOrder.getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void treatsCancellingAnAlreadyCancelledOrderAsSuccessful() {
        Order order = new Order();
        order.setStatus(OrderStatus.CANCELLED);
        when(orderRepository.findById(13L)).thenReturn(Optional.of(order));

        orderService.cancelOrder(13L);

        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        verify(orderRepository, never()).save(order);
    }

    private Order readyOrder(LocalDateTime createdAt) {
        Order order = new Order();
        order.setStatus(OrderStatus.READY);
        order.setEtaMinutes(30);
        order.setCreatedAt(createdAt);
        order.setUpdatedAt(createdAt);
        return order;
    }
}
