package com.fooddelivery.cart.dto;

import java.math.BigDecimal;

public record CartItemResponse(
        Long id,
        String name,
        BigDecimal price,
        int quantity,
        Long restaurantId,
        String restaurantName
) {}
