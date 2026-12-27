package com.fooddelivery.cart.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.math.BigDecimal;

@Entity
@Table(name = "customer_cart_items",
        indexes = @Index(name = "idx_customer_cart_items_customer_id", columnList = "customer_id"),
        uniqueConstraints = @UniqueConstraint(name = "uk_customer_cart_dish", columnNames = {"customer_id", "dish_id"}))
public class CustomerCartItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "dish_id", nullable = false)
    private Long dishId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "restaurant_id", nullable = false)
    private Long restaurantId;

    @Column(name = "restaurant_name", nullable = false)
    private String restaurantName;

    protected CustomerCartItem() {
    }

    public CustomerCartItem(Long customerId, Long dishId, String name, BigDecimal price, int quantity,
                            Long restaurantId, String restaurantName) {
        this.customerId = customerId;
        this.dishId = dishId;
        this.name = name;
        this.price = price;
        this.quantity = quantity;
        this.restaurantId = restaurantId;
        this.restaurantName = restaurantName;
    }

    public Long getId() { return id; }
    public Long getCustomerId() { return customerId; }
    public Long getDishId() { return dishId; }
    public String getName() { return name; }
    public BigDecimal getPrice() { return price; }
    public int getQuantity() { return quantity; }
    public Long getRestaurantId() { return restaurantId; }
    public String getRestaurantName() { return restaurantName; }
}
