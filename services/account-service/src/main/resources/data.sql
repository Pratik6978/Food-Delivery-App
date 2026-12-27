INSERT INTO users (first_name, last_name, email, phone, password, role, active, created_at)
VALUES 
('John', 'Doe', 'john.doe@email.com', '555-1001', '$2a$10$N9qo8LLOwgngekY9FopjEeJ1rlrj1kIe6vX0V0G1Z0J5Yq4Y2LZyC', 'CUSTOMER', true, NOW()),
('Jane', 'Smith', 'jane.smith@email.com', '555-1002', '$2a$10$N9qo8LLOwgngekY9FopjEeJ1rlrj1kIe6vX0V0G1Z0J5Yq4Y2LZyC', 'CUSTOMER', true, NOW()),
('Admin', 'Restaurant', 'admin@restaurant.com', '555-1003', '$2a$10$N9qo8LLOwgngekY9FopjEeJ1rlrj1kIe6vX0V0G1Z0J5Yq4Y2LZyC', 'RESTAURANT_ADMIN', true, NOW()),
('Courier', 'One', 'courier@fooddelivery.com', '555-1004', '$2a$10$N9qo8LLOwgngekY9FopjEeJ1rlrj1kIe6vX0V0G1Z0J5Yq4Y2LZyC', 'COURIER', true, NOW());