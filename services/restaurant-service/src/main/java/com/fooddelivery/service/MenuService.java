package com.fooddelivery.service;

import com.fooddelivery.model.Menu;
import com.fooddelivery.repository.RestaurantRepository;
import com.fooddelivery.repository.MenuRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MenuService {
    private static final Logger log = LoggerFactory.getLogger(MenuService.class);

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
        Menu savedMenu = menuRepository.save(menu);
        log.info("Menu created, menuId={}", savedMenu.getId());
        return savedMenu;
    }

    public Menu createMenuForRestaurant(Long restaurantId, Menu menu) {
        menu.setRestaurant(restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new RuntimeException("Restaurant not found")));
        Menu savedMenu = menuRepository.save(menu);
        log.info("Menu created, menuId={} restaurantId={}", savedMenu.getId(), restaurantId);
        return savedMenu;
    }

    public Menu updateMenu(Long id, Menu menu) {
        Menu existing = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu not found"));
        
        existing.setName(menu.getName());
        existing.setDescription(menu.getDescription());
        existing.setItemType(menu.getItemType());
        existing.setPrice(menu.getPrice());
        existing.setAvailable(menu.isAvailable());
        
        Menu savedMenu = menuRepository.save(existing);
        log.info("Menu updated, menuId={}", savedMenu.getId());
        return savedMenu;
    }

    public void deleteMenu(Long id) {
        menuRepository.deleteById(id);
        log.info("Menu deleted, menuId={}", id);
    }

    public Menu toggleAvailability(Long id) {
        Menu menu = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu not found"));
        
        menu.setAvailable(!menu.isAvailable());
        Menu savedMenu = menuRepository.save(menu);
        log.info("Menu availability changed, menuId={} available={}",
                savedMenu.getId(), savedMenu.isAvailable());
        return savedMenu;
    }
}