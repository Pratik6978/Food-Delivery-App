package com.fooddelivery.payment.dto;

import java.math.BigDecimal;

public record RefundReceipt(BigDecimal amountRefunded, BigDecimal walletBalance) {}
