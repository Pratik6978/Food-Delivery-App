package com.fooddelivery.repository;

import com.fooddelivery.model.Delivery;
import com.fooddelivery.model.DeliveryStatus;
import com.fooddelivery.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DeliveryRepository extends JpaRepository<Delivery, Long> {
    List<Delivery> findByCourier(User courier);
    List<Delivery> findByStatus(DeliveryStatus status);
    List<Delivery> findByCourierId(Long courierId);
    List<Delivery> findByStatusAndCourierId(DeliveryStatus status, Long courierId);
}