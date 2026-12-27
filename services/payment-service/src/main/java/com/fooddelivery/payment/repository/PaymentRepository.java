package com.fooddelivery.payment.repository;

import com.fooddelivery.payment.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByOrderIdOrderByCreatedAtDesc(Long orderId);
    List<Payment> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Payment> findByOrderIdAndCustomerIdOrderByCreatedAtDesc(Long orderId, Long customerId);
}
