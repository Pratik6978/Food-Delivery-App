package com.fooddelivery.service;

import com.fooddelivery.model.*;
import com.fooddelivery.repository.DeliveryRepository;
import com.fooddelivery.repository.OrderRepository;
import com.fooddelivery.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class DeliveryService {
    private final DeliveryRepository deliveryRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    @Autowired
    public DeliveryService(DeliveryRepository deliveryRepository, OrderRepository orderRepository, UserRepository userRepository) {
        this.deliveryRepository = deliveryRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    public Delivery createDelivery(Long orderId, Long courierId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        
        User courier = userRepository.findById(courierId)
                .orElseThrow(() -> new RuntimeException("Courier not found"));
        
        Delivery delivery = new Delivery(order, courier, order.getDeliveryAddress(), order.getDeliveryAddress());
        delivery.setStatus(DeliveryStatus.ASSIGNED);
        delivery.setStartedAt(LocalDateTime.now());
        
        return deliveryRepository.save(delivery);
    }

    public List<Delivery> getDeliveriesByCourier(Long courierId) {
        User courier = userRepository.findById(courierId)
                .orElseThrow(() -> new RuntimeException("Courier not found"));
        return deliveryRepository.findByCourier(courier);
    }

    public List<Delivery> getDeliveriesByStatus(DeliveryStatus status) {
        return deliveryRepository.findByStatus(status);
    }

    public Optional<Delivery> getDeliveryById(Long deliveryId) {
        return deliveryRepository.findById(deliveryId);
    }

    @Transactional
    public Delivery updateDeliveryStatus(Long deliveryId, DeliveryStatus status) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        
        delivery.setStatus(status);
        delivery.setUpdatedAt(LocalDateTime.now());
        
        if (status == DeliveryStatus.DELIVERED) {
            delivery.setCompletedAt(LocalDateTime.now());
        }
        
        return deliveryRepository.save(delivery);
    }

    public void cancelDelivery(Long deliveryId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        
        delivery.setStatus(DeliveryStatus.CANCELLED);
        delivery.setUpdatedAt(LocalDateTime.now());
        deliveryRepository.save(delivery);
    }

    public List<Delivery> getPendingDeliveries() {
        return deliveryRepository.findByStatus(DeliveryStatus.PENDING);
    }

    public List<Delivery> getActiveDeliveries() {
        return deliveryRepository.findByStatus(DeliveryStatus.IN_TRANSIT);
    }
}