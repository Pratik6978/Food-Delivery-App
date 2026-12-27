package com.fooddelivery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record SavedAddressRequest(
        String id,
        @NotBlank String label,
        @NotBlank String line1,
        @NotNull String line2,
        @NotNull String area,
        @NotNull String city,
        @NotNull String state,
        @NotNull @Pattern(regexp = "(?:\\d{6})?") String postalCode,
        boolean isDefault,
        Double latitude,
        Double longitude
) {}
