package com.fooddelivery.dto;

import com.fooddelivery.model.User;

public record UserUpdateResponse(User user, String token) {}
