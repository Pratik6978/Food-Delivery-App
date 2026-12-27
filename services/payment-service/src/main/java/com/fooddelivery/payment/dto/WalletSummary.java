package com.fooddelivery.payment.dto;

import java.math.BigDecimal;
import java.util.List;

public record WalletSummary(BigDecimal balance, List<WalletTransactionView> transactions) {}
