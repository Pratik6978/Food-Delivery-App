package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.model.SavedAddress;
import com.fooddelivery.dto.SavedAddressRequest;
import com.fooddelivery.dto.SavedAddressResponse;
import com.fooddelivery.repository.SavedAddressRepository;
import com.fooddelivery.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService implements UserDetailsService {
    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final SavedAddressRepository savedAddressRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    public UserService(UserRepository userRepository, SavedAddressRepository savedAddressRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.savedAddressRepository = savedAddressRepository;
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
        
        User savedUser = userRepository.save(user);
        log.info("Customer account registered, userId={}", savedUser.getId());
        return savedUser;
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
        
        User savedUser = userRepository.save(user);
        log.info("Restaurant admin account registered, userId={}", savedUser.getId());
        return savedUser;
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
        
        User savedUser = userRepository.save(existing);
        log.info("User profile updated, userId={}", savedUser.getId());
        return savedUser;
    }

    @Transactional(readOnly = true)
    public List<SavedAddressResponse> getSavedAddresses(Long userId) {
        return savedAddressRepository.findByUserId(userId).stream()
                .sorted((left, right) -> {
                    int defaultOrder = Boolean.compare(right.isDefaultAddress(), left.isDefaultAddress());
                    return defaultOrder != 0 ? defaultOrder : left.getId().compareTo(right.getId());
                })
                .map(UserService::toAddressResponse)
                .toList();
    }

    @Transactional
    public List<SavedAddressResponse> importSavedAddresses(Long userId, List<SavedAddressRequest> requests) {
        Set<String> requestIds = new HashSet<>();
        List<SavedAddress> toSave = new ArrayList<>();
        boolean hasDefault = savedAddressRepository.findByUserId(userId).stream()
                .anyMatch(SavedAddress::isDefaultAddress);
        boolean incomingDefault = requests.stream().anyMatch(SavedAddressRequest::isDefault);
        for (int index = 0; index < requests.size(); index++) {
            SavedAddressRequest request = requests.get(index);
            String id = addressId(request);
            if (!requestIds.add(id)) {
                throw new IllegalArgumentException("Address IDs must be unique");
            }
            if (!savedAddressRepository.existsById(id)) {
                boolean isDefault = !hasDefault && (request.isDefault() || (!incomingDefault && index == 0));
                toSave.add(toAddressEntity(userId, request, id, isDefault));
                hasDefault |= isDefault;
            }
        }
        savedAddressRepository.saveAll(toSave);
        return getSavedAddresses(userId);
    }

    @Transactional
    public List<SavedAddressResponse> replaceSavedAddresses(Long userId, List<SavedAddressRequest> requests) {
        Set<String> requestIds = new HashSet<>();
        List<String> addressIds = new ArrayList<>();
        for (SavedAddressRequest request : requests) {
            String id = addressId(request);
            if (!requestIds.add(id)) {
                throw new IllegalArgumentException("Address IDs must be unique");
            }
            addressIds.add(id);
            savedAddressRepository.findById(id).ifPresent(existing -> {
                if (!existing.getUserId().equals(userId)) {
                    throw new IllegalArgumentException("Address does not belong to this account");
                }
            });
        }

        List<SavedAddress> existing = savedAddressRepository.findByUserId(userId);
        boolean hasDefault = requests.stream().anyMatch(SavedAddressRequest::isDefault);
        boolean defaultAssigned = false;
        List<SavedAddress> replacements = new ArrayList<>();
        for (int index = 0; index < requests.size(); index++) {
            SavedAddressRequest request = requests.get(index);
            boolean isDefault = !defaultAssigned && (request.isDefault() || (!hasDefault && index == 0));
            defaultAssigned |= isDefault;
            replacements.add(toAddressEntity(userId, request, addressIds.get(index), isDefault));
        }
        savedAddressRepository.saveAll(replacements);
        savedAddressRepository.deleteAll(existing.stream()
                .filter(address -> !requestIds.contains(address.getId()))
                .toList());

        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        user.setAddress(replacements.stream()
                .filter(SavedAddress::isDefaultAddress)
                .findFirst()
                .map(UserService::formatAddress)
                .orElse(null));
        userRepository.save(user);
        return getSavedAddresses(userId);
    }

    private static String addressId(SavedAddressRequest request) {
        return request.id() == null || request.id().isBlank() ? UUID.randomUUID().toString() : request.id();
    }

    private static SavedAddress toAddressEntity(Long userId, SavedAddressRequest request,
                                                String id, boolean isDefault) {
        return new SavedAddress(id, userId, request.label(), request.line1(), request.line2(), request.area(),
                request.city(), request.state(), request.postalCode(), isDefault,
                request.latitude(), request.longitude());
    }

    private static SavedAddressResponse toAddressResponse(SavedAddress address) {
        return new SavedAddressResponse(address.getId(), address.getLabel(), address.getLine1(),
                address.getLine2(), address.getArea(), address.getCity(), address.getState(),
                address.getPostalCode(), address.isDefaultAddress(), address.getLatitude(), address.getLongitude());
    }

    private static String formatAddress(SavedAddress address) {
        return String.join(", ", List.of(address.getLine1(), address.getLine2(), address.getArea(),
                address.getCity(), address.getState(), address.getPostalCode()).stream()
                .filter(part -> !part.isBlank())
                .toList());
    }

    @Transactional
    public void anonymizeAccount(User user) {
        String accountId = user.getId().toString();
        savedAddressRepository.deleteAllByUserId(user.getId());
        user.setFirstName("Deleted");
        user.setLastName("Account");
        user.setEmail("deleted-account-" + accountId + "@deleted.invalid");
        user.setPhone("deleted-account-" + accountId);
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setAddress(null);
        user.setAvatar(null);
        user.setActive(false);
        userRepository.save(user);
        log.info("User account anonymized, userId={}", user.getId());
    }

    public User toggleUserActive(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        user.setActive(!user.isActive());
        User savedUser = userRepository.save(user);
        log.info("User account active status changed, userId={} active={}",
                savedUser.getId(), savedUser.isActive());
        return savedUser;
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
