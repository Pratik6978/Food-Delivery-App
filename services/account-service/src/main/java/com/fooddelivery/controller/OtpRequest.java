package com.fooddelivery.controller;

import jakarta.validation.constraints.NotBlank;

public record OtpRequest(
        @NotBlank String identifier,
        @NotBlank String channel
) {}
