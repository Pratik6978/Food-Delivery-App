package com.fooddelivery.controller;

import com.fooddelivery.model.Dish;
import com.fooddelivery.service.DishService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dishes")
@CrossOrigin(origins = "*")
public class DishController {
    private final DishService dishService;

    @Autowired
    public DishController(DishService dishService) {
        this.dishService = dishService;
    }

    @GetMapping("/menu/{menuId}")
    public List<Dish> getDishesByMenu(@PathVariable Long menuId) {
        return dishService.getDishesByMenu(menuId);
    }

    @GetMapping("/menu/{menuId}/available")
    public List<Dish> getAvailableDishesByMenu(@PathVariable Long menuId) {
        return dishService.getAvailableDishesByMenu(menuId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Dish> getDishById(@PathVariable Long id) {
        return dishService.getDishById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Dish> createDish(@RequestBody Dish dish) {
        Dish created = dishService.createDish(dish);
        return ResponseEntity.ok(created);
    }

    @PostMapping("/menu/{menuId}")
    public ResponseEntity<Dish> createMenuDish(@PathVariable Long menuId, @RequestBody Dish dish) {
        return ResponseEntity.ok(dishService.createDishForMenu(menuId, dish));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Dish> updateDish(@PathVariable Long id, @RequestBody Dish dish) {
        try {
            Dish updated = dishService.updateDish(id, dish);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDish(@PathVariable Long id) {
        try {
            dishService.deleteDish(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<Dish> toggleAvailability(@PathVariable Long id) {
        try {
            Dish updated = dishService.toggleAvailability(id);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
}