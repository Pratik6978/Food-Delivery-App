package com.fooddelivery.repository;

import com.fooddelivery.model.Dish;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DishRepository extends JpaRepository<Dish, Long> {
    List<Dish> findByMenuId(Long menuId);
    List<Dish> findByMenuIdAndAvailableTrue(Long menuId);
}