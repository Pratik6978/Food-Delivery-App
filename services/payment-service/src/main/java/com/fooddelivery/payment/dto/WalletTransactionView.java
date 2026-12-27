package com.fooddelivery.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WalletTransactionView(
        Long id,
        Long orderId,
        String type,
        BigDecimal amount,
        String description,
        LocalDateTime createdAt
) {}
