package com.fooddelivery.dto;

public record SavedAddressResponse(
        String id,
        String label,
        String line1,
        String line2,
        String area,
        String city,
        String state,
        String postalCode,
        boolean isDefault,
        Double latitude,
        Double longitude
) {}
