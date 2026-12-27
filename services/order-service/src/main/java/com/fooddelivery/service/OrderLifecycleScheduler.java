package com.fooddelivery.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class OrderLifecycleScheduler {
    private final OrderService orderService;

    public OrderLifecycleScheduler(OrderService orderService) {
        this.orderService = orderService;
    }

    @Scheduled(fixedDelay = 5_000)
    public void advanceOrders() {
        orderService.advanceTimedOrders();
    }
}
