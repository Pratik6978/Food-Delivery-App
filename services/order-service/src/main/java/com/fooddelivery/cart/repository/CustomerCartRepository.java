package com.fooddelivery.cart.repository;

import com.fooddelivery.cart.model.CustomerCartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomerCartRepository extends JpaRepository<CustomerCartItem, Long> {
    List<CustomerCartItem> findByCustomerIdOrderByIdAsc(Long customerId);
    void deleteAllByCustomerId(Long customerId);
}
