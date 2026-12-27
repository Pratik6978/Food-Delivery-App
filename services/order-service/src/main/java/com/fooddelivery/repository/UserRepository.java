package com.fooddelivery.repository;

import com.fooddelivery.model.User;
import com.fooddelivery.model.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhone(String phone);
    Optional<User> findFirstByRoleAndActiveTrueOrderByIdAsc(UserRole role);
    Boolean existsByEmail(String email);
    Boolean existsByPhone(String phone);
}