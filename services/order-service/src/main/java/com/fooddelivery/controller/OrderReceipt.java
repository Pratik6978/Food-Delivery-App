package com.fooddelivery.controller;

import com.fooddelivery.model.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderReceipt(Long id, OrderStatus status, BigDecimal subtotal, BigDecimal tax,
                           BigDecimal deliveryFee, BigDecimal platformFee, BigDecimal total,
                           Integer etaMinutes, LocalDateTime createdAt) {}
