package com.fooddelivery.service;

import com.fooddelivery.model.Dish;
import com.fooddelivery.repository.MenuRepository;
import com.fooddelivery.repository.DishRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DishService {
    private final DishRepository dishRepository;
    private final MenuRepository menuRepository;

    @Autowired
    public DishService(DishRepository dishRepository, MenuRepository menuRepository) {
        this.dishRepository = dishRepository;
        this.menuRepository = menuRepository;
    }

    public List<Dish> getDishesByMenu(Long menuId) {
        return dishRepository.findByMenuId(menuId);
    }

    public List<Dish> getAvailableDishesByMenu(Long menuId) {
        return dishRepository.findByMenuIdAndAvailableTrue(menuId);
    }

    public Optional<Dish> getDishById(Long id) {
        return dishRepository.findById(id);
    }

    public Dish createDish(Dish dish) {
        return dishRepository.save(dish);
    }

    public Dish createDishForMenu(Long menuId, Dish dish) {
        dish.setMenu(menuRepository.findById(menuId)
                .orElseThrow(() -> new RuntimeException("Menu not found")));
        return dishRepository.save(dish);
    }

    public Dish updateDish(Long id, Dish dish) {
        Dish existing = dishRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dish not found"));
        
        existing.setName(dish.getName());
        existing.setDescription(dish.getDescription());
        existing.setImage(dish.getImage());
        existing.setPrice(dish.getPrice());
        existing.setAvailable(dish.isAvailable());
        
        return dishRepository.save(existing);
    }

    public void deleteDish(Long id) {
        dishRepository.deleteById(id);
    }

    public Dish toggleAvailability(Long id) {
        Dish dish = dishRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dish not found"));
        
        dish.setAvailable(!dish.isAvailable());
        return dishRepository.save(dish);
    }
}