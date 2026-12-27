package com.fooddelivery.service;

import com.fooddelivery.model.Menu;
import com.fooddelivery.repository.RestaurantRepository;
import com.fooddelivery.repository.MenuRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MenuService {
    private final MenuRepository menuRepository;
    private final RestaurantRepository restaurantRepository;

    @Autowired
    public MenuService(MenuRepository menuRepository, RestaurantRepository restaurantRepository) {
        this.menuRepository = menuRepository;
        this.restaurantRepository = restaurantRepository;
    }

    public List<Menu> getMenusByRestaurant(Long restaurantId) {
        return menuRepository.findByRestaurantId(restaurantId);
    }

    public List<Menu> getAvailableMenusByRestaurant(Long restaurantId) {
        return menuRepository.findByRestaurantIdAndAvailableTrue(restaurantId);
    }

    public Optional<Menu> getMenuById(Long id) {
        return menuRepository.findById(id);
    }

    public Menu createMenu(Menu menu) {
        return menuRepository.save(menu);
    }

    public Menu createMenuForRestaurant(Long restaurantId, Menu menu) {
        menu.setRestaurant(restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new RuntimeException("Restaurant not found")));
        return menuRepository.save(menu);
    }

    public Menu updateMenu(Long id, Menu menu) {
        Menu existing = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu not found"));
        
        existing.setName(menu.getName());
        existing.setDescription(menu.getDescription());
        existing.setItemType(menu.getItemType());
        existing.setPrice(menu.getPrice());
        existing.setAvailable(menu.isAvailable());
        
        return menuRepository.save(existing);
    }

    public void deleteMenu(Long id) {
        menuRepository.deleteById(id);
    }

    public Menu toggleAvailability(Long id) {
        Menu menu = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu not found"));
        
        menu.setAvailable(!menu.isAvailable());
        return menuRepository.save(menu);
    }
}