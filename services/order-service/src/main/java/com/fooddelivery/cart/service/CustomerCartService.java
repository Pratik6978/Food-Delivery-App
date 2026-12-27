package com.fooddelivery.cart.service;

import com.fooddelivery.cart.dto.CartItemRequest;
import com.fooddelivery.cart.dto.CartItemResponse;
import com.fooddelivery.cart.model.CustomerCartItem;
import com.fooddelivery.cart.repository.CustomerCartRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class CustomerCartService {
    private static final Logger log = LoggerFactory.getLogger(CustomerCartService.class);

    private final CustomerCartRepository cartRepository;

    public CustomerCartService(CustomerCartRepository cartRepository) {
        this.cartRepository = cartRepository;
    }

    @Transactional(readOnly = true)
    public List<CartItemResponse> getCart(Long customerId) {
        return cartRepository.findByCustomerIdOrderByIdAsc(customerId).stream()
                .map(CustomerCartService::toResponse)
                .toList();
    }

    @Transactional
    public List<CartItemResponse> replaceCart(Long customerId, List<CartItemRequest> items) {
        Set<Long> dishIds = new HashSet<>();
        Long restaurantId = null;
        for (CartItemRequest item : items) {
            if (!dishIds.add(item.id())) {
                throw new IllegalArgumentException("A dish can appear only once in the cart");
            }
            if (restaurantId != null && !restaurantId.equals(item.restaurantId())) {
                throw new IllegalArgumentException("A cart can contain items from only one restaurant");
            }
            restaurantId = item.restaurantId();
        }

        cartRepository.deleteAllByCustomerId(customerId);
        cartRepository.saveAll(items.stream()
                .map(item -> new CustomerCartItem(customerId, item.id(), item.name(), item.price(),
                        item.quantity(), item.restaurantId(), item.restaurantName()))
                .toList());
        log.info("Customer cart saved, customerId={} itemCount={}", customerId, items.size());
        return getCart(customerId);
    }

    private static CartItemResponse toResponse(CustomerCartItem item) {
        return new CartItemResponse(item.getDishId(), item.getName(), item.getPrice(), item.getQuantity(),
                item.getRestaurantId(), item.getRestaurantName());
    }
}
