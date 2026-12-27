package com.fooddelivery.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CheckoutOrderRequest(
        @NotNull Long customerId,
        @NotNull Long restaurantId,
        @NotBlank String deliveryAddress,
        Double deliveryLatitude,
        Double deliveryLongitude,
        @NotEmpty List<@Valid CheckoutItemRequest> items
) {
    public record CheckoutItemRequest(@NotNull Long dishId, @NotNull @Min(1) Integer quantity) {}
}
