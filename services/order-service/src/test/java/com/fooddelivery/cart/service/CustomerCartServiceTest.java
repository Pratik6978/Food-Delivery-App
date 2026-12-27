package com.fooddelivery.cart.service;

import com.fooddelivery.cart.dto.CartItemRequest;
import com.fooddelivery.cart.repository.CustomerCartRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

class CustomerCartServiceTest {
    private final CustomerCartRepository cartRepository = mock(CustomerCartRepository.class);
    private final CustomerCartService cartService = new CustomerCartService(cartRepository);

    @Test
    void replacesCartForTheAuthenticatedCustomer() {
        CartItemRequest item = new CartItemRequest(21L, "Noodles", new BigDecimal("180.00"),
                2, 8L, "Noodle House");

        cartService.replaceCart(15L, List.of(item));

        verify(cartRepository).deleteAllByCustomerId(15L);
        verify(cartRepository).saveAll(argThat(items -> items.iterator().next().getCustomerId().equals(15L)));
    }

    @Test
    void rejectsCartsWithItemsFromDifferentRestaurants() {
        CartItemRequest first = new CartItemRequest(21L, "Noodles", new BigDecimal("180.00"),
                1, 8L, "Noodle House");
        CartItemRequest second = new CartItemRequest(22L, "Pizza", new BigDecimal("240.00"),
                1, 9L, "Pizza House");

        assertThrows(IllegalArgumentException.class,
                () -> cartService.replaceCart(15L, List.of(first, second)));
        verifyNoInteractions(cartRepository);
    }
}
