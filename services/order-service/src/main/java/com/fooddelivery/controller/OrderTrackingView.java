package com.fooddelivery.controller;

import com.fooddelivery.model.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderTrackingView(
        Long id,
        OrderStatus status,
        Long restaurantId,
        String restaurantName,
        String restaurantAddress,
        Double restaurantLatitude,
        Double restaurantLongitude,
        String deliveryAddress,
        Double deliveryLatitude,
        Double deliveryLongitude,
        BigDecimal total,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        Integer etaMinutes,
        LocalDateTime estimatedDeliveryAt,
        String courierName,
        boolean courierAssigned,
        Double courierLatitude,
        Double courierLongitude,
        LocalDateTime courierLocationUpdatedAt
) {}
