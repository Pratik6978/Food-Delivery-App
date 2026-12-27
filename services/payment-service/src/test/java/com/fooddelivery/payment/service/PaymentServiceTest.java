package com.fooddelivery.payment.service;

import com.fooddelivery.payment.dto.CreatePaymentRequest;
import com.fooddelivery.payment.dto.RefundReceipt;
import com.fooddelivery.payment.model.Payment;
import com.fooddelivery.payment.model.PaymentStatus;
import com.fooddelivery.payment.model.Wallet;
import com.fooddelivery.payment.model.WalletTransaction;
import com.fooddelivery.payment.model.WalletTransactionType;
import com.fooddelivery.payment.repository.PaymentRepository;
import com.fooddelivery.payment.repository.WalletRepository;
import com.fooddelivery.payment.repository.WalletTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PaymentServiceTest {
    private PaymentRepository paymentRepository;
    private WalletRepository walletRepository;
    private WalletTransactionRepository walletTransactionRepository;
    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentRepository = mock(PaymentRepository.class);
        walletRepository = mock(WalletRepository.class);
        walletTransactionRepository = mock(WalletTransactionRepository.class);
        paymentService = new PaymentService(paymentRepository, walletRepository, walletTransactionRepository);
    }

    @Test
    void walletPaymentDebitsBalanceAndSucceeds() {
        Wallet wallet = new Wallet(7L);
        wallet.setBalance(new BigDecimal("50.00"));
        when(paymentRepository.findByOrderIdAndCustomerIdOrderByCreatedAtDesc(12L, 7L)).thenReturn(List.of());
        when(walletRepository.findLockedByCustomerId(7L)).thenReturn(Optional.of(wallet));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Payment payment = paymentService.create(new CreatePaymentRequest(
                12L, 7L, new BigDecimal("18.50"), "INR", "WALLET"));

        assertEquals(PaymentStatus.SUCCEEDED, payment.getStatus());
        assertEquals(new BigDecimal("31.50"), wallet.getBalance());
        verify(walletTransactionRepository).save(argThat(transaction ->
                transaction.getType() == WalletTransactionType.DEBIT
                        && transaction.getAmount().compareTo(new BigDecimal("18.50")) == 0));
    }

    @Test
    void walletPaymentRejectsInsufficientBalance() {
        Wallet wallet = new Wallet(7L);
        wallet.setBalance(new BigDecimal("5.00"));
        when(paymentRepository.findByOrderIdAndCustomerIdOrderByCreatedAtDesc(12L, 7L)).thenReturn(List.of());
        when(walletRepository.findLockedByCustomerId(7L)).thenReturn(Optional.of(wallet));

        assertThrows(IllegalStateException.class, () -> paymentService.create(new CreatePaymentRequest(
                12L, 7L, new BigDecimal("18.50"), "INR", "WALLET")));
        assertEquals(new BigDecimal("5.00"), wallet.getBalance());
        verify(paymentRepository, never()).save(any(Payment.class));
        verify(walletTransactionRepository, never()).save(any(WalletTransaction.class));
    }

    @Test
    void refundIsIdempotentAndDoesNotCreditTwice() {
        Wallet wallet = new Wallet(7L);
        wallet.setBalance(new BigDecimal("18.50"));
        WalletTransaction existingRefund = new WalletTransaction(
                7L, 12L, WalletTransactionType.CREDIT, new BigDecimal("18.50"),
                "ORDER_REFUND:12", "Refund for order #12");
        when(walletRepository.findLockedByCustomerId(7L)).thenReturn(Optional.of(wallet));
        when(walletTransactionRepository.findByReference("ORDER_REFUND:12"))
                .thenReturn(Optional.of(existingRefund));

        RefundReceipt receipt = paymentService.refundOrderToWallet(12L, 7L);

        assertEquals(new BigDecimal("18.50"), receipt.amountRefunded());
        assertEquals(new BigDecimal("18.50"), receipt.walletBalance());
        verify(walletTransactionRepository, never()).save(any(WalletTransaction.class));
    }

    @Test
    void refundCreditsSuccessfulPrepaidPayment() {
        Wallet wallet = new Wallet(7L);
        wallet.setBalance(new BigDecimal("4.00"));
        Payment payment = new Payment();
        payment.setCustomerId(7L);
        payment.setOrderId(12L);
        payment.setAmount(new BigDecimal("18.50"));
        payment.setMethod("CARD");
        payment.setStatus(PaymentStatus.SUCCEEDED);
        when(walletRepository.findLockedByCustomerId(7L)).thenReturn(Optional.of(wallet));
        when(walletTransactionRepository.findByReference("ORDER_REFUND:12")).thenReturn(Optional.empty());
        when(paymentRepository.findByOrderIdAndCustomerIdOrderByCreatedAtDesc(12L, 7L))
                .thenReturn(List.of(payment));

        RefundReceipt receipt = paymentService.refundOrderToWallet(12L, 7L);

        assertEquals(new BigDecimal("18.50"), receipt.amountRefunded());
        assertEquals(new BigDecimal("22.50"), receipt.walletBalance());
        assertEquals(PaymentStatus.REFUNDED, payment.getStatus());
        verify(walletTransactionRepository).save(any(WalletTransaction.class));
    }
}
