package com.fooddelivery.controller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasswordResetCompletionRequest(
        @NotBlank String challengeId,
        @NotBlank String code,
        @NotBlank @Size(min = 8) String newPassword
) {}
