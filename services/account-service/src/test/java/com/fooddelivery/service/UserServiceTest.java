package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserServiceTest {
    @Test
    void anonymizesAccountWithoutDeletingTheUserRow() {
        UserRepository userRepository = mock(UserRepository.class);
        UserService userService = new UserService(userRepository, new BCryptPasswordEncoder());
        User user = new User();
        user.setId(12L);
        user.setFirstName("Asha");
        user.setLastName("Shah");
        user.setEmail("asha@example.com");
        user.setPhone("+911234567890");
        user.setPassword("old-encoded-password");
        user.setAddress("Personal address");
        user.setAvatar("private-avatar");
        user.setActive(true);

        userService.anonymizeAccount(user);

        assertEquals("Deleted", user.getFirstName());
        assertEquals("Account", user.getLastName());
        assertEquals("deleted-account-12@deleted.invalid", user.getEmail());
        assertEquals("deleted-account-12", user.getPhone());
        assertNull(user.getAddress());
        assertNull(user.getAvatar());
        assertFalse(user.isActive());
        assertNotEquals("old-encoded-password", user.getPassword());
        verify(userRepository).save(user);
        verify(userRepository, never()).delete(any(User.class));
    }
}
