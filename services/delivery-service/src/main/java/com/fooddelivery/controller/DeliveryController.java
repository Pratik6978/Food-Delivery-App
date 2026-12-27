package com.fooddelivery.controller;

import com.fooddelivery.model.Delivery;
import com.fooddelivery.model.DeliveryStatus;
import com.fooddelivery.service.DeliveryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/deliveries")
@CrossOrigin(origins = "*")
public class DeliveryController {
    private final DeliveryService deliveryService;

    @Autowired
    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @PostMapping
    public ResponseEntity<Delivery> createDelivery(@RequestBody Map<String, Long> request) {
        try {
            Long orderId = request.get("orderId");
            Long courierId = request.get("courierId");
            
            Delivery created = deliveryService.createDelivery(orderId, courierId);
            return ResponseEntity.ok(created);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/courier/{courierId}")
    public List<Delivery> getDeliveriesByCourier(@PathVariable Long courierId) {
        return deliveryService.getDeliveriesByCourier(courierId);
    }

    @GetMapping("/{deliveryId}")
    public ResponseEntity<Delivery> getDeliveryById(@PathVariable Long deliveryId) {
        return deliveryService.getDeliveryById(deliveryId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{deliveryId}/status")
    public ResponseEntity<Delivery> updateDeliveryStatus(@PathVariable Long deliveryId, @RequestBody Map<String, String> statusUpdate) {
        try {
            String status = statusUpdate.get("status");
            DeliveryStatus newStatus = DeliveryStatus.valueOf(status);
            
            Delivery updated = deliveryService.updateDeliveryStatus(deliveryId, newStatus);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/status/{status}")
    public List<Delivery> getDeliveriesByStatus(@PathVariable String status) {
        DeliveryStatus deliveryStatus = DeliveryStatus.valueOf(status);
        return deliveryService.getDeliveriesByStatus(deliveryStatus);
    }

    @PostMapping("/{deliveryId}/cancel")
    public ResponseEntity<Void> cancelDelivery(@PathVariable Long deliveryId) {
        try {
            deliveryService.cancelDelivery(deliveryId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}