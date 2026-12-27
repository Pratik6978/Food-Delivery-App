package com.fooddelivery.payment.service;

import com.fooddelivery.payment.dto.CreatePaymentRequest;
import com.fooddelivery.payment.dto.RefundReceipt;
import com.fooddelivery.payment.dto.WalletSummary;
import com.fooddelivery.payment.dto.WalletTransactionView;
import com.fooddelivery.payment.model.Payment;
import com.fooddelivery.payment.model.PaymentStatus;
import com.fooddelivery.payment.model.Wallet;
import com.fooddelivery.payment.model.WalletTransaction;
import com.fooddelivery.payment.model.WalletTransactionType;
import com.fooddelivery.payment.repository.PaymentRepository;
import com.fooddelivery.payment.repository.WalletRepository;
import com.fooddelivery.payment.repository.WalletTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;

    public PaymentService(PaymentRepository paymentRepository, WalletRepository walletRepository,
                          WalletTransactionRepository walletTransactionRepository) {
        this.paymentRepository = paymentRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
    }

    @Transactional
    public Payment create(CreatePaymentRequest request) {
        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if ("WALLET".equals(request.method())) {
            if (request.orderId() == null) {
                throw new IllegalArgumentException("An order is required for wallet payment");
            }
            Optional<Payment> existing = paymentRepository
                    .findByOrderIdAndCustomerIdOrderByCreatedAtDesc(request.orderId(), request.customerId())
                    .stream()
                    .filter(payment -> "WALLET".equals(payment.getMethod())
                            && payment.getStatus() == PaymentStatus.SUCCEEDED)
                    .findFirst();
            if (existing.isPresent()) {
                log.info("Reusing wallet payment, orderId={} customerId={}",
                        request.orderId(), request.customerId());
                return existing.get();
            }

            Wallet wallet = getOrCreateLockedWallet(request.customerId());
            if (wallet.getBalance().compareTo(amount) < 0) {
                throw new IllegalStateException("Your wallet balance is too low for this order");
            }
            wallet.setBalance(wallet.getBalance().subtract(amount));
            walletTransactionRepository.save(new WalletTransaction(
                    request.customerId(), request.orderId(), WalletTransactionType.DEBIT, amount,
                    "ORDER_PAYMENT:" + request.orderId(), "Payment for order #" + request.orderId()));
        }

        Payment payment = new Payment();
        payment.setOrderId(request.orderId());
        payment.setCustomerId(request.customerId());
        payment.setAmount(amount);
        payment.setCurrency(request.currency());
        payment.setMethod(request.method());
        if ("WALLET".equals(request.method())) {
            payment.setStatus(PaymentStatus.SUCCEEDED);
            payment.setProviderReference("WALLET-" + UUID.randomUUID());
        } else {
            payment.setStatus(PaymentStatus.PENDING);
        }
        Payment savedPayment = paymentRepository.save(payment);
        log.info("Payment created, paymentId={} orderId={} customerId={} method={} status={}",
                savedPayment.getId(), savedPayment.getOrderId(), savedPayment.getCustomerId(),
                savedPayment.getMethod(), savedPayment.getStatus());
        return savedPayment;
    }

    @Transactional
    public WalletSummary getWallet(Long customerId) {
        Wallet wallet = walletRepository.findByCustomerId(customerId)
                .orElseGet(() -> {
                    Wallet createdWallet = walletRepository.save(new Wallet(customerId));
                    log.info("Wallet created, customerId={}", customerId);
                    return createdWallet;
                });
        List<WalletTransactionView> transactions = walletTransactionRepository
                .findTop20ByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(transaction -> new WalletTransactionView(
                        transaction.getId(), transaction.getOrderId(), transaction.getType().name(),
                        transaction.getAmount(), transaction.getDescription(), transaction.getCreatedAt()))
                .toList();
        return new WalletSummary(wallet.getBalance(), transactions);
    }

    @Transactional
    public RefundReceipt refundOrderToWallet(Long orderId, Long customerId) {
        Wallet wallet = getOrCreateLockedWallet(customerId);
        String reference = "ORDER_REFUND:" + orderId;
        Optional<WalletTransaction> previousRefund = walletTransactionRepository.findByReference(reference);
        if (previousRefund.isPresent()) {
            log.info("Refund already recorded, orderId={} customerId={}", orderId, customerId);
            return new RefundReceipt(previousRefund.get().getAmount(), wallet.getBalance());
        }

        List<Payment> payments = paymentRepository.findByOrderIdAndCustomerIdOrderByCreatedAtDesc(orderId, customerId);
        Optional<Payment> successfulPayment = payments.stream()
                .filter(payment -> payment.getStatus() == PaymentStatus.SUCCEEDED)
                .filter(payment -> !"COD".equals(payment.getMethod()))
                .findFirst();
        if (successfulPayment.isEmpty()) {
            payments.stream()
                    .filter(payment -> payment.getStatus() == PaymentStatus.PENDING)
                    .forEach(payment -> payment.setStatus(PaymentStatus.CANCELLED));
            paymentRepository.saveAll(payments);
            log.info("No refundable payment found, orderId={} customerId={}", orderId, customerId);
            return new RefundReceipt(BigDecimal.ZERO.setScale(2), wallet.getBalance());
        }

        Payment payment = successfulPayment.get();
        BigDecimal amount = payment.getAmount();
        wallet.setBalance(wallet.getBalance().add(amount));
        payment.setStatus(PaymentStatus.REFUNDED);
        payments.stream()
                .filter(pending -> pending.getStatus() == PaymentStatus.PENDING)
                .forEach(pending -> pending.setStatus(PaymentStatus.CANCELLED));
        walletTransactionRepository.save(new WalletTransaction(
                customerId, orderId, WalletTransactionType.CREDIT, amount, reference,
                "Refund for order #" + orderId));
        paymentRepository.saveAll(payments);
        log.info("Refund credited to wallet, paymentId={} orderId={} customerId={}",
                payment.getId(), orderId, customerId);
        return new RefundReceipt(amount, wallet.getBalance());
    }

    @Transactional
    public Payment completeDemoPayment(Long paymentId) {
        Payment payment = getPayment(paymentId);
        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new IllegalStateException("Only pending payments can be completed");
        }
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderReference("DEMO-" + UUID.randomUUID());
        Payment completedPayment = paymentRepository.save(payment);
        log.info("Demo payment completed, paymentId={} orderId={} customerId={}",
                completedPayment.getId(), completedPayment.getOrderId(), completedPayment.getCustomerId());
        return completedPayment;
    }

    @Transactional(readOnly = true)
    public Payment getPayment(Long paymentId) {
        return paymentRepository.findById(paymentId)
                .orElseThrow(() -> new PaymentNotFoundException(paymentId));
    }

    @Transactional(readOnly = true)
    public List<Payment> getByOrder(Long orderId) {
        return paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId);
    }

    @Transactional(readOnly = true)
    public List<Payment> getByCustomer(Long customerId) {
        return paymentRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    private Wallet getOrCreateLockedWallet(Long customerId) {
        return walletRepository.findLockedByCustomerId(customerId)
                .orElseGet(() -> {
                    Wallet createdWallet = walletRepository.saveAndFlush(new Wallet(customerId));
                    log.info("Wallet created, customerId={}", customerId);
                    return createdWallet;
                });
    }

    public static class PaymentNotFoundException extends RuntimeException {
        public PaymentNotFoundException(Long id) { super("Payment " + id + " was not found"); }
    }
}
