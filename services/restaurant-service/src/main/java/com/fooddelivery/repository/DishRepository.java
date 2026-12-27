package com.fooddelivery.repository;

import com.fooddelivery.model.Dish;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DishRepository extends JpaRepository<Dish, Long> {
    List<Dish> findByMenuId(Long menuId);
    List<Dish> findByMenuIdAndAvailableTrue(Long menuId);

    @Query("""
            select distinct d.menu.restaurant.id
            from Dish d
            where d.available = true
              and d.menu.available = true
              and (lower(d.name) like lower(concat('%', :category, '%'))
                   or lower(d.description) like lower(concat('%', :category, '%')))
            """)
    List<Long> findRestaurantIdsByAvailableDishCategory(@Param("category") String category);
}