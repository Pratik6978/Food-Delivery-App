package com.fooddelivery.repository;

import com.fooddelivery.model.SavedAddress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SavedAddressRepository extends JpaRepository<SavedAddress, String> {
    List<SavedAddress> findByUserId(Long userId);
    void deleteAllByUserId(Long userId);
}
