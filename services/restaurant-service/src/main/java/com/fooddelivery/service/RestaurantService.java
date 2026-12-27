package com.fooddelivery.service;

import com.fooddelivery.model.Restaurant;
import com.fooddelivery.repository.DishRepository;
import com.fooddelivery.repository.RestaurantRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RestaurantService {
    private static final Logger log = LoggerFactory.getLogger(RestaurantService.class);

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
        Restaurant savedRestaurant = restaurantRepository.save(restaurant);
        log.info("Restaurant created, restaurantId={}", savedRestaurant.getId());
        return savedRestaurant;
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
        
        Restaurant savedRestaurant = restaurantRepository.save(existing);
        log.info("Restaurant updated, restaurantId={}", savedRestaurant.getId());
        return savedRestaurant;
    }

    public void deleteRestaurant(Long id) {
        restaurantRepository.deleteById(id);
        log.info("Restaurant deleted, restaurantId={}", id);
    }

    public Restaurant toggleAvailability(Long id) {
        Restaurant restaurant = restaurantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Restaurant not found"));
        
        restaurant.setActive(!restaurant.isActive());
        Restaurant savedRestaurant = restaurantRepository.save(restaurant);
        log.info("Restaurant availability changed, restaurantId={} active={}",
                savedRestaurant.getId(), savedRestaurant.isActive());
        return savedRestaurant;
    }
}
