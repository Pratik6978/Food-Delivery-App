package com.fooddelivery.service;

import com.fooddelivery.model.Restaurant;
import com.fooddelivery.repository.DishRepository;
import com.fooddelivery.repository.RestaurantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RestaurantService {
    private final RestaurantRepository restaurantRepository;
    private final DishRepository dishRepository;

    @Autowired
    public RestaurantService(RestaurantRepository restaurantRepository, DishRepository dishRepository) {
        this.restaurantRepository = restaurantRepository;
        this.dishRepository = dishRepository;
    }

    public List<Restaurant> getAllActiveRestaurants() {
        return restaurantRepository.findByActiveTrueOrderByName();
    }

    public List<Restaurant> getRestaurantsByCuisine(String cuisine) {
        return restaurantRepository.findByCuisine(cuisine);
    }

    @Transactional(readOnly = true)
    public List<Restaurant> getRestaurantsByDishCategory(String category) {
        List<Long> restaurantIds = dishRepository.findRestaurantIdsByAvailableDishCategory(category.trim());
        return restaurantIds.isEmpty()
                ? List.of()
                : restaurantRepository.findByIdInAndActiveTrueOrderByName(restaurantIds);
    }

    public Optional<Restaurant> getRestaurantById(Long id) {
        return restaurantRepository.findById(id);
    }

    public Restaurant createRestaurant(Restaurant restaurant) {
        restaurant.setActive(true);
        return restaurantRepository.save(restaurant);
    }

    public Restaurant updateRestaurant(Long id, Restaurant restaurant) {
        Restaurant existing = restaurantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Restaurant not found"));
        
        existing.setName(restaurant.getName());
        existing.setDescription(restaurant.getDescription());
        existing.setCuisine(restaurant.getCuisine());
        existing.setAddress(restaurant.getAddress());
        existing.setPhone(restaurant.getPhone());
        existing.setEmail(restaurant.getEmail());
        existing.setLogo(restaurant.getLogo());
        existing.setOpeningTime(restaurant.getOpeningTime());
        existing.setClosingTime(restaurant.getClosingTime());
        existing.setActive(restaurant.isActive());
        
        return restaurantRepository.save(existing);
    }

    public void deleteRestaurant(Long id) {
        restaurantRepository.deleteById(id);
    }

    public Restaurant toggleAvailability(Long id) {
        Restaurant restaurant = restaurantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Restaurant not found"));
        
        restaurant.setActive(!restaurant.isActive());
        return restaurantRepository.save(restaurant);
    }
}
