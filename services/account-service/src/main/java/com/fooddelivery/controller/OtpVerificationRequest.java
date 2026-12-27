package com.fooddelivery.controller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record OtpVerificationRequest(
        @NotBlank String challengeId,
        @NotBlank @Pattern(regexp = "\\d{6}") String code
) {}
