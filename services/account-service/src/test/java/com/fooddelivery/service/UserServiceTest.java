package com.fooddelivery.service;

import com.fooddelivery.model.User;
import com.fooddelivery.model.SavedAddress;
import com.fooddelivery.dto.SavedAddressRequest;
import com.fooddelivery.repository.SavedAddressRepository;
import com.fooddelivery.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserServiceTest {
    @Test
    void anonymizesAccountWithoutDeletingTheUserRow() {
        UserRepository userRepository = mock(UserRepository.class);
        SavedAddressRepository savedAddressRepository = mock(SavedAddressRepository.class);
        UserService userService = new UserService(userRepository, savedAddressRepository, new BCryptPasswordEncoder());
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
        verify(savedAddressRepository).deleteAllByUserId(12L);
    }

    @Test
    void replacesSavedAddressesForTheAccountAndUpdatesItsPrimaryAddress() {
        UserRepository userRepository = mock(UserRepository.class);
        SavedAddressRepository addressRepository = mock(SavedAddressRepository.class);
        UserService userService = new UserService(userRepository, addressRepository, new BCryptPasswordEncoder());
        User user = new User();
        user.setId(12L);
        when(userRepository.findById(12L)).thenReturn(Optional.of(user));
        when(addressRepository.findById("home")).thenReturn(Optional.empty());
        when(addressRepository.findByUserId(12L)).thenReturn(List.of());
        SavedAddressRequest address = new SavedAddressRequest(
                "home", "Home", "12 Main St", "Apt 4", "Central", "Pune", "Maharashtra",
                "411001", true, 18.5, 73.8);

        userService.replaceSavedAddresses(12L, List.of(address));

        assertEquals("12 Main St, Apt 4, Central, Pune, Maharashtra, 411001", user.getAddress());
        verify(addressRepository).saveAll(argThat(saved -> saved.iterator().next().getUserId().equals(12L)));
    }

    @Test
    void rejectsReplacingAnAddressOwnedByAnotherAccount() {
        UserRepository userRepository = mock(UserRepository.class);
        SavedAddressRepository addressRepository = mock(SavedAddressRepository.class);
        UserService userService = new UserService(userRepository, addressRepository, new BCryptPasswordEncoder());
        when(addressRepository.findById("other-account"))
                .thenReturn(Optional.of(new SavedAddress("other-account", 99L, "Home", "1 Main St",
                        "Apt 4", "Central", "Pune", "Maharashtra", "411001", true, null, null)));

        assertThrows(IllegalArgumentException.class,
                () -> userService.replaceSavedAddresses(12L, List.of(new SavedAddressRequest(
                        "other-account", "Home", "1 Main St", "Apt 4", "Central", "Pune",
                        "Maharashtra", "411001", true, null, null))));
        verifyNoInteractions(userRepository);
        verify(addressRepository, never()).saveAll(any());
    }

    @Test
    void generatesUniqueIdsAndAllowsOnlyOneDefaultAddress() {
        UserRepository userRepository = mock(UserRepository.class);
        SavedAddressRepository addressRepository = mock(SavedAddressRepository.class);
        UserService userService = new UserService(userRepository, addressRepository, new BCryptPasswordEncoder());
        User user = new User();
        user.setId(12L);
        when(userRepository.findById(12L)).thenReturn(Optional.of(user));
        when(addressRepository.findById(anyString())).thenReturn(Optional.empty());
        when(addressRepository.findByUserId(12L)).thenReturn(List.of());
        SavedAddressRequest home = new SavedAddressRequest(
                null, "Home", "12 Main St", "Apt 4", "Central", "Pune", "Maharashtra",
                "411001", true, null, null);
        SavedAddressRequest work = new SavedAddressRequest(
                null, "Work", "20 Main St", "Floor 2", "Central", "Pune", "Maharashtra",
                "411001", true, null, null);

        userService.replaceSavedAddresses(12L, List.of(home, work));

        verify(addressRepository).saveAll(argThat(saved -> {
            var addresses = saved.iterator();
            SavedAddress first = addresses.next();
            SavedAddress second = addresses.next();
            return !addresses.hasNext()
                    && !first.getId().equals(second.getId())
                    && first.isDefaultAddress() != second.isDefaultAddress();
        }));
    }
}
