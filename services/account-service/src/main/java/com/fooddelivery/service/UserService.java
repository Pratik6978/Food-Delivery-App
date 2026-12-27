package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
public class UserService implements UserDetailsService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User registerUser(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already in use");
        }
        
        if (userRepository.existsByPhone(user.getPhone())) {
            throw new RuntimeException("Phone number already in use");
        }
        
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRole(com.fooddelivery.model.UserRole.CUSTOMER);
        user.setActive(true);
        
        return userRepository.save(user);
    }

    public User registerRestaurantAdmin(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already in use");
        }
        
        if (userRepository.existsByPhone(user.getPhone())) {
            throw new RuntimeException("Phone number already in use");
        }
        
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRole(com.fooddelivery.model.UserRole.RESTAURANT_ADMIN);
        user.setActive(true);
        
        return userRepository.save(user);
    }

    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    public Optional<User> getUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public Optional<User> getCurrentUser(String email) {
        return getUserByEmail(email);
    }

    public User updateUser(Long id, User user) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        existing.setFirstName(user.getFirstName());
        existing.setLastName(user.getLastName());
        existing.setEmail(user.getEmail());
        existing.setPhone(user.getPhone());
        existing.setAddress(user.getAddress());
        existing.setAvatar(user.getAvatar());
        
        return userRepository.save(existing);
    }

    public void anonymizeAccount(User user) {
        String accountId = user.getId().toString();
        user.setFirstName("Deleted");
        user.setLastName("Account");
        user.setEmail("deleted-account-" + accountId + "@deleted.invalid");
        user.setPhone("deleted-account-" + accountId);
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setAddress(null);
        user.setAvatar(null);
        user.setActive(false);
        userRepository.save(user);
    }

    public User toggleUserActive(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        user.setActive(!user.isActive());
        return userRepository.save(user);
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        
        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                java.util.Collections.emptyList()
        );
    }
}
