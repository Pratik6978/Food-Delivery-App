package com.fooddelivery.repository;

import com.fooddelivery.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomer(com.fooddelivery.model.User customer);
    @Query("select o from Order o where o.customer.id = :customerId and (o.hiddenFromHistory = false or o.hiddenFromHistory is null)")
    List<Order> findVisibleHistoryByCustomerId(@Param("customerId") Long customerId);
    List<Order> findByRestaurantId(Long restaurantId);
    List<Order> findByStatus(com.fooddelivery.model.OrderStatus status);
    List<Order> findByStatusInOrderByUpdatedAtDesc(List<com.fooddelivery.model.OrderStatus> statuses);
    List<Order> findByStatusAndCourierUserIdIsNullOrderByUpdatedAtDesc(com.fooddelivery.model.OrderStatus status);
    List<Order> findByCourierUserIdOrderByUpdatedAtDesc(Long courierUserId);
    List<Order> findByCustomerIdAndStatus(Long customerId, com.fooddelivery.model.OrderStatus status);
}
