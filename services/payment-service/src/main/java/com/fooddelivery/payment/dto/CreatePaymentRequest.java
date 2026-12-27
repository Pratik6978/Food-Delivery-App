package com.fooddelivery.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;

public record CreatePaymentRequest(
        Long orderId,
        @NotNull Long customerId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @NotBlank @Pattern(regexp = "INR", message = "Only INR is supported by the sandbox") String currency,
        @NotBlank @Pattern(regexp = "CARD|UPI|COD|WALLET", message = "Choose CARD, UPI, COD or WALLET") String method
) {}
