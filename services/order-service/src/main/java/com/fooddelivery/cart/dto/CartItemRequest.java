package com.fooddelivery.cart.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record CartItemRequest(
        @NotNull @Positive Long id,
        @NotBlank String name,
        @NotNull @DecimalMin("0.0") BigDecimal price,
        @Min(1) @Max(100) int quantity,
        @NotNull @Positive Long restaurantId,
        @NotBlank String restaurantName
) {}
