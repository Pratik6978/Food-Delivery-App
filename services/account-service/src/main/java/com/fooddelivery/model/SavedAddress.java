package com.fooddelivery.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(name = "saved_addresses", indexes = @Index(name = "idx_saved_addresses_user_id", columnList = "user_id"))
public class SavedAddress {
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String label;

    @Column(nullable = false)
    private String line1;

    @Column(nullable = false)
    private String line2;

    @Column(nullable = false)
    private String area;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String state;

    @Column(name = "postal_code", nullable = false, length = 6)
    private String postalCode;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress;

    private Double latitude;
    private Double longitude;

    protected SavedAddress() {
    }

    public SavedAddress(String id, Long userId, String label, String line1, String line2, String area,
                        String city, String state, String postalCode, boolean defaultAddress,
                        Double latitude, Double longitude) {
        this.id = id;
        this.userId = userId;
        this.label = label;
        this.line1 = line1;
        this.line2 = line2;
        this.area = area;
        this.city = city;
        this.state = state;
        this.postalCode = postalCode;
        this.defaultAddress = defaultAddress;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public String getId() { return id; }
    public Long getUserId() { return userId; }
    public String getLabel() { return label; }
    public String getLine1() { return line1; }
    public String getLine2() { return line2; }
    public String getArea() { return area; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public String getPostalCode() { return postalCode; }
    public boolean isDefaultAddress() { return defaultAddress; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
}
