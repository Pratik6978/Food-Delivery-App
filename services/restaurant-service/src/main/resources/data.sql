-- Indian Restaurants
INSERT INTO restaurants (name, description, cuisine, address, phone, email, logo, latitude, longitude, opening_time, closing_time, active)
VALUES
('Aroma''s Hyderabad House', 'Hyderabadi biryani, Mughlai and North Indian dishes', 'Hyderabadi, Mughlai', '1207, S 152/2/1B, KPIT Cummins, Marunji Road, Opposite Krishna Petrol Pump, Hinjawadi, Pune, Maharashtra 411057', '+91 84469 20001', '', 'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=1200&q=85', 18.59406, 73.73466, '12:00:00', '23:00:00', true),
('Swarashtra Restaurant', 'Maharashtrian meals and local specialties', 'Maharashtrian', 'TCS Blue Ridge Approach Road, near Infosys Circle, Hinjawadi, Pune, Maharashtra 411057', '+91 98812 11318', 'swarashtrahinjawdi@gmail.com', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=85', 18.58370, 73.73189, '12:30:00', '23:00:00', true),
('Around the World at Grand Tamanna', 'Multi-cuisine dining at Grand Tamanna Hotel', 'Multi-cuisine', 'Plot No. 16, Hinjawadi Phase II, Rajiv Gandhi Infotech Park, Hinjawadi, Pune, Maharashtra 411057', '+91 20 6693 5000', '', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85', 18.5937554, 73.7075087, '11:00:00', '23:00:00', true),
('Blue Ridge Bistro', 'Comforting Indian favorites and global cafe plates', 'Cafe, Indian', 'Blue Ridge Township, Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10001', '', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=85', 18.5838, 73.7258, '08:00:00', '22:30:00', true),
('The Deccan Tiffin Room', 'Fresh South Indian breakfasts, meals and snacks', 'South Indian', 'Hinjawadi Phase 1, near Infosys Circle, Pune, Maharashtra 411057', '+91 98700 10002', '', 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=1200&q=85', 18.5901, 73.7381, '07:00:00', '22:00:00', true),
('Tandoor & Thyme', 'North Indian tandoor specialties and curries', 'North Indian', 'Wakad-Hinjawadi Road, Hinjawadi, Pune, Maharashtra 411057', '+91 98700 10003', '', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1200&q=85', 18.5992, 73.7621, '11:30:00', '23:00:00', true),
('Maratha Spice Kitchen', 'Homestyle Maharashtrian thalis and regional curries', 'Maharashtrian', 'Hinjawadi Phase 2, Pune, Maharashtra 411057', '+91 98700 10004', '', 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=1200&q=85', 18.5913, 73.7117, '10:30:00', '22:30:00', true),
('Wok This Way', 'Quick wok-tossed noodles, rice and Indo-Chinese favorites', 'Chinese, Asian', 'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10005', '', 'https://images.unsplash.com/photo-1563240279-9eec0d7be2c2?auto=format&fit=crop&w=1200&q=85', 18.5862, 73.7342, '11:00:00', '23:00:00', true),
('Little Italy Oven', 'Wood-fired pizzas, pasta and Italian comfort food', 'Italian, Pizza', 'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10006', '', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=85', 18.5842, 73.7392, '11:00:00', '23:00:00', true),
('Green Bowl Co.', 'Fresh salads, grain bowls and wholesome wraps', 'Healthy, Salads', 'Blue Ridge Township, Hinjawadi, Pune, Maharashtra 411057', '+91 98700 10007', '', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85', 18.5826, 73.7282, '09:00:00', '21:30:00', true),
('Curry Leaf Express', 'Everyday South Indian curries, rice and dosas', 'South Indian', 'Hinjawadi Phase 2, Pune, Maharashtra 411057', '+91 98700 10008', '', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1200&q=85', 18.5945, 73.7134, '08:00:00', '22:00:00', true),
('Pune Street Bites', 'Popular Pune snacks, chaat and street-food classics', 'Street food', 'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10009', '', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1200&q=85', 18.5883, 73.7309, '10:00:00', '23:00:00', true),
('Saffron Garden Kitchen', 'Aromatic biryanis, kebabs and rich Mughlai dishes', 'Mughlai, Biryani', 'Wakad-Hinjawadi Road, Pune, Maharashtra 411057', '+91 98700 10010', '', 'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=1200&q=85', 18.6001, 73.7578, '11:00:00', '23:00:00', true);

-- Sample Menus for Spice Route (restaurant_id = 1)
INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
VALUES 
('Starters', 'Appetizers and small plates', 'STARTER', 0.0, 1, true),
('Main Course', 'Signature North Indian dishes', 'MAIN_COURSE', 0.0, 1, true),
('Breads', 'Freshly baked Indian breads', 'BREAD', 0.0, 1, true),
('Rice Dishes', 'Fragrant biryanis and rice dishes', 'RICE', 0.0, 1, true),
('Desserts', 'Traditional Indian sweets', 'DESSERT', 0.0, 1, true),
('Drinks', 'Beverages and Indian drinks', 'DRINK', 0.0, 1, true);

-- Sample Dishes for Spice Route
INSERT INTO dishes (name, description, image, price, menu_id, available)
VALUES 
-- Starters
('Paneer Tikka', 'Grilled cottage cheese with spices and yogurt', 'paneer_tikka.jpg', 249, 1, true),
('Chicken Tikka', 'Marinated chicken grilled in tandoor oven', 'chicken_tikka.jpg', 299, 1, true),
('Veg Pakora', 'Crispy vegetable fritters with chutney', 'veg_pakora.jpg', 199, 1, true),
('Mutton Seekh Kebab', 'Minced mutton skewers with spices', 'mutton_seekh.jpg', 349, 1, true),
-- Main Course
('Butter Chicken', 'Creamy tomato-based curry with tender chicken', 'butter_chicken.jpg', 399, 2, true),
('Paneer Makhani', 'Cottage cheese in creamy tomato gravy', 'paneer_makhani.jpg', 349, 2, true),
('Chicken Biryani', 'Fragrant basmati rice with spiced chicken', 'chicken_biryani.jpg', 299, 2, true),
('Rogan Josh', 'Slow-cooked lamb in aromatic yogurt sauce', 'rogan_josh.jpg', 449, 2, true),
-- Breads
('Tandoori Roti', 'Traditional Indian flatbread', 'tandoori_roti.jpg', 49, 3, true),
('Butter Naan', 'Freshly baked flatbread with butter', 'butter_naan.jpg', 89, 3, true),
('Garlic Naan', 'Naan with garlic and butter', 'garlic_naan.jpg', 99, 3, true),
('Masala Dosa', 'Crispy rice crepe with potato filling', 'masala_dosa.jpg', 149, 3, true),
-- Rice Dishes
('Vegetable Biryani', 'Fragrant rice with mixed vegetables and spices', 'vegetable_biryani.jpg', 249, 4, true),
-- Desserts
('Gulab Jamun', 'Milk-solid-based dessert soaked in syrup', 'gulab_jamun.jpg', 199, 5, true),
('Rasmalai', 'Soft cottage cheese balls in sweet milk', 'rasmalai.jpg', 199, 5, true),
-- Drinks
('Mango Lassi', 'Yogurt-based drink with mango', 'mango_lassi.jpg', 149, 6, true),
('Masala Chai', 'Spiced Indian tea', 'masala_chai.jpg', 99, 6, true);

-- Sample Menus for Taste of Mumbai (restaurant_id = 2)
INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
VALUES 
('Starters', 'Appetizers and snacks', 'STARTER', 0.0, 2, true),
('Main Course', 'Traditional Maharashtrian dishes', 'MAIN_COURSE', 0.0, 2, true),
('Punjabi Special', 'North Indian favorites', 'PUNJABI', 0.0, 2, true),
('Rice & Biryani', 'Rice dishes and biryanis', 'RICE', 0.0, 2, true),
('Desserts', 'Indian sweets', 'DESSERT', 0.0, 2, true);

-- Sample Dishes for Taste of Mumbai
INSERT INTO dishes (name, description, image, price, menu_id, available)
VALUES 
-- Starters
('Pav Bhaji', 'Mixed vegetable curry with buttered rolls', 'pav_bhaji.jpg', 199, 7, true),
('Vada Pav', 'Spicy potato fritter in bread bun', 'vada_pav.jpg', 79, 7, true),
('Misal Pav', 'Spicy sprout curry with pav', 'misal_pav.jpg', 169, 7, true),
('Puran Poli', 'Sweet flatbread with jaggery and gram flour', 'puran_poli.jpg', 129, 7, true),
-- Main Course
('Chicken Curry', 'Traditional Maharashtrian chicken curry', 'chicken_curry.jpg', 349, 8, true),
('Mutton Curry', 'Rich mutton curry with Maharashtrian spices', 'mutton_curry.jpg', 449, 8, true),
('Fish Curry', 'Malvani style fish curry', 'fish_curry.jpg', 399, 8, true),
('Rice Biryani', 'Hyderabadi style rice biryani', 'rice_biryani.jpg', 299, 8, true),
-- Punjabi Special
('Tandoori Roti', 'Traditional Indian flatbread', 'tandoori_roti.jpg', 49, 9, true),
('Butter Naan', 'Freshly baked flatbread with butter', 'butter_naan.jpg', 89, 9, true),
('Aloo Paratha', 'Stuffed wheat flatbread with potato', 'aloo_paratha.jpg', 119, 9, true),
('Butter Chicken', 'Creamy tomato-based curry', 'butter_chicken.jpg', 399, 9, true),
('Paneer Makhani', 'Cottage cheese in creamy gravy', 'paneer_makhani.jpg', 349, 9, true),
-- Desserts
('Mango Lassi', 'Yogurt-based drink with mango', 'mango_lassi.jpg', 149, 10, true),
('Gulab Jamun', 'Milk-solid-based dessert soaked in syrup', 'gulab_jamun.jpg', 199, 10, true);

-- Sample Menus for Hyderabadi Delights (restaurant_id = 3)
INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
VALUES 
('Biryani', 'Exquisite Hyderabadi biryanis', 'BIRYANI', 0.0, 3, true),
('Kebabs', 'Mughlai style kebabs', 'KEBABS', 0.0, 3, true),
('Curries', 'Rich Mughlai curries', 'CURRIES', 0.0, 3, true),
('Breads', 'Indian breads', 'BREAD', 0.0, 3, true),
('Desserts', 'Traditional sweets', 'DESSERT', 0.0, 3, true);

-- Sample Dishes for Hyderabadi Delights
INSERT INTO dishes (name, description, image, price, menu_id, available)
VALUES 
-- Biryani
('Chicken Biryani', 'Hyderabadi style chicken biryani', 'chicken_biryani.jpg', 299, 11, true),
('Mutton Biryani', 'Premium mutton biryani with saffron', 'mutton_biryani.jpg', 399, 11, true),
('Vegetable Biryani', 'Mixed vegetable biryani', 'vegetable_biryani.jpg', 249, 11, true),
-- Kebabs
('Seekh Kebab', 'Minced meat skewers with spices', 'seekh_kebab.jpg', 299, 12, true),
('Chicken Tikka', 'Marinated chicken grilled in tandoor', 'chicken_tikka.jpg', 299, 12, true),
('Mutton Seekh', 'Minced mutton skewers', 'mutton_seekh.jpg', 349, 12, true),
-- Curries
('Butter Chicken', 'Creamy tomato-based curry', 'butter_chicken.jpg', 399, 13, true),
('Rogan Josh', 'Slow-cooked lamb curry', 'rogan_josh.jpg', 449, 13, true),
('Mutton Curry', 'Rich mutton curry', 'mutton_curry.jpg', 449, 13, true),
-- Breads
('Butter Naan', 'Freshly baked flatbread with butter', 'butter_naan.jpg', 89, 14, true),
('Garlic Naan', 'Naan with garlic and butter', 'garlic_naan.jpg', 99, 14, true),
('Tandoori Roti', 'Traditional Indian flatbread', 'tandoori_roti.jpg', 49, 14, true),
-- Desserts
('Mango Lassi', 'Yogurt-based drink with mango', 'mango_lassi.jpg', 149, 15, true),
('Gulab Jamun', 'Milk-solid-based dessert soaked in syrup', 'gulab_jamun.jpg', 199, 15, true);

INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
SELECT 'Popular dishes', 'House favorites from our kitchen', 'MAIN_COURSE', 0.0, r.id, true
FROM restaurants r
WHERE r.name IN (
    'Blue Ridge Bistro', 'The Deccan Tiffin Room', 'Tandoor & Thyme', 'Maratha Spice Kitchen',
    'Wok This Way', 'Little Italy Oven', 'Green Bowl Co.', 'Curry Leaf Express',
    'Pune Street Bites', 'Saffron Garden Kitchen'
)
AND NOT EXISTS (SELECT 1 FROM menus m WHERE m.restaurant_id = r.id AND m.name = 'Popular dishes');

INSERT INTO dishes (name, description, image, price, menu_id, available)
SELECT d.name, d.description, d.image, d.price, m.id, true
FROM (VALUES
    ('Blue Ridge Bistro', 'Paneer tikka wrap', 'Chargrilled paneer with mint chutney in a soft wrap', 'paneer_tikka_wrap.jpg', 229),
    ('Blue Ridge Bistro', 'Masala grilled sandwich', 'Toasted sandwich with spiced vegetables and cheese', 'masala_sandwich.jpg', 179),
    ('Blue Ridge Bistro', 'Classic chicken bowl', 'Grilled chicken, rice and fresh vegetables', 'chicken_bowl.jpg', 279),
    ('The Deccan Tiffin Room', 'Masala dosa', 'Crisp dosa with potato masala and chutneys', 'masala_dosa.jpg', 159),
    ('The Deccan Tiffin Room', 'Idli sambar', 'Steamed idlis with sambar and coconut chutney', 'idli_sambar.jpg', 119),
    ('The Deccan Tiffin Room', 'South Indian meals', 'Rice, seasonal vegetables, sambar and rasam', 'south_indian_meals.jpg', 229),
    ('Tandoor & Thyme', 'Paneer tikka masala', 'Tandoor-grilled paneer in a creamy tomato gravy', 'paneer_tikka_masala.jpg', 329),
    ('Tandoor & Thyme', 'Dal makhani', 'Slow-cooked black lentils finished with butter', 'dal_makhani.jpg', 279),
    ('Tandoor & Thyme', 'Chicken tikka kebab', 'Yogurt-marinated chicken grilled in the tandoor', 'chicken_tikka_kebab.jpg', 349),
    ('Maratha Spice Kitchen', 'Misal pav', 'Sprouted bean curry with farsan, onions and pav', 'misal_pav.jpg', 179),
    ('Maratha Spice Kitchen', 'Pithla bhakri', 'Traditional gram-flour curry with jowar bhakri', 'pithla_bhakri.jpg', 219),
    ('Maratha Spice Kitchen', 'Kothimbir vadi', 'Crisp coriander and gram-flour bites', 'kothimbir_vadi.jpg', 149),
    ('Wok This Way', 'Veg hakka noodles', 'Wok-tossed noodles with crunchy vegetables', 'veg_hakka_noodles.jpg', 219),
    ('Wok This Way', 'Chilli paneer', 'Paneer tossed with peppers in a tangy chilli sauce', 'chilli_paneer.jpg', 289),
    ('Wok This Way', 'Chicken fried rice', 'Wok-fried rice with chicken, egg and vegetables', 'chicken_fried_rice.jpg', 269),
    ('Little Italy Oven', 'Margherita pizza', 'Tomato, mozzarella and fresh basil', 'margherita_pizza.jpg', 299),
    ('Little Italy Oven', 'Penne arrabbiata', 'Penne pasta in a spicy tomato sauce', 'penne_arrabbiata.jpg', 329),
    ('Little Italy Oven', 'Four cheese garlic bread', 'Toasted garlic bread with a blend of cheeses', 'cheese_garlic_bread.jpg', 219),
    ('Green Bowl Co.', 'Roasted veggie grain bowl', 'Seasonal roasted vegetables over herbed grains', 'veggie_grain_bowl.jpg', 269),
    ('Green Bowl Co.', 'Avocado garden salad', 'Greens, avocado, cherry tomato and lemon dressing', 'avocado_salad.jpg', 299),
    ('Green Bowl Co.', 'Paneer protein wrap', 'Grilled paneer, greens and yogurt dressing', 'paneer_wrap.jpg', 249),
    ('Curry Leaf Express', 'Ghee podi idli', 'Soft idli tossed with ghee and spiced lentil powder', 'podi_idli.jpg', 149),
    ('Curry Leaf Express', 'Lemon rice', 'Tempered rice with lemon, peanuts and curry leaves', 'lemon_rice.jpg', 179),
    ('Curry Leaf Express', 'Andhra chicken curry', 'Spicy regional chicken curry with steamed rice', 'andhra_chicken.jpg', 329),
    ('Pune Street Bites', 'Vada pav', 'Spiced potato fritter in a bun with chutneys', 'vada_pav.jpg', 69),
    ('Pune Street Bites', 'Dahi puri', 'Crisp puris with potato, yogurt and chutneys', 'dahi_puri.jpg', 139),
    ('Pune Street Bites', 'Pav bhaji', 'Buttery vegetable bhaji served with toasted pav', 'pav_bhaji.jpg', 189),
    ('Saffron Garden Kitchen', 'Chicken dum biryani', 'Fragrant basmati rice layered with spiced chicken', 'chicken_dum_biryani.jpg', 329),
    ('Saffron Garden Kitchen', 'Mutton seekh kebab', 'Chargrilled minced mutton with aromatic spices', 'mutton_seekh_kebab.jpg', 369),
    ('Saffron Garden Kitchen', 'Paneer lababdar', 'Paneer in a rich tomato and cashew gravy', 'paneer_lababdar.jpg', 319)
) AS d(restaurant_name, name, description, image, price)
JOIN restaurants r ON r.name = d.restaurant_name
JOIN menus m ON m.restaurant_id = r.id AND m.name = 'Popular dishes'
WHERE NOT EXISTS (SELECT 1 FROM dishes existing WHERE existing.menu_id = m.id AND existing.name = d.name);

INSERT INTO restaurants (
    name, description, cuisine, address, phone, email, logo, latitude, longitude,
    opening_time, closing_time, active
)
SELECT seed.name, seed.description, seed.cuisine, seed.address, seed.phone, seed.email,
       seed.logo, seed.latitude, seed.longitude, seed.opening_time, seed.closing_time, true
FROM (VALUES
    ('Burger Barn', 'Juicy burgers, loaded fries and fast-food favorites', 'Burgers, American',
     'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10101', '',
     'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=85',
     18.5870, 73.7350, TIME '10:00:00', TIME '23:00:00'),
    ('Momo House', 'Steamed and pan-fried momos with house-made chutneys', 'Tibetan, Chinese',
     'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10102', '',
     'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1200&q=85',
     18.5890, 73.7390, TIME '11:00:00', TIME '22:30:00'),
    ('Sweet Slice Bakery', 'Fresh cakes, pastries and baked desserts', 'Bakery, Desserts',
     'Wakad-Hinjawadi Road, Pune, Maharashtra 411057', '+91 98700 10103', '',
     'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=85',
     18.5980, 73.7580, TIME '09:00:00', TIME '22:00:00'),
    ('Paratha & Thali Kitchen', 'Comforting parathas, thalis and homestyle meals', 'North Indian, Thali',
     'Hinjawadi Phase 2, Pune, Maharashtra 411057', '+91 98700 10104', '',
     'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=1200&q=85',
     18.5920, 73.7140, TIME '08:00:00', TIME '22:30:00'),
    ('Wakad Burger Club', 'Smash burgers, crispy fries and classic shakes', 'Burgers, American',
     'Wakad-Hinjawadi Road, Pune, Maharashtra 411057', '+91 98700 10105', '',
     'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=1200&q=85',
     18.5960, 73.7540, TIME '10:00:00', TIME '23:00:00'),
    ('Slice House Pizza', 'Hand-stretched pizzas baked fresh to order', 'Pizza, Italian',
     'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10106', '',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=85',
     18.5860, 73.7410, TIME '11:00:00', TIME '23:00:00'),
    ('Pizza Yard', 'Loaded pizzas, garlic bread and Italian favorites', 'Pizza, Italian',
     'Hinjawadi Phase 2, Pune, Maharashtra 411057', '+91 98700 10107', '',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=85',
     18.5940, 73.7160, TIME '11:00:00', TIME '23:00:00'),
    ('Cake Studio', 'Celebration cakes and fresh dessert slices', 'Bakery, Desserts',
     'Blue Ridge Township, Hinjawadi, Pune, Maharashtra 411057', '+91 98700 10108', '',
     'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=85',
     18.5810, 73.7290, TIME '09:00:00', TIME '22:00:00'),
    ('Dumpling Corner', 'Steamed dumplings, momos and spicy dipping sauces', 'Tibetan, Chinese',
     'Hinjawadi Phase 1, Pune, Maharashtra 411057', '+91 98700 10109', '',
     'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1200&q=85',
     18.5910, 73.7360, TIME '11:00:00', TIME '22:30:00')
) AS seed(name, description, cuisine, address, phone, email, logo, latitude, longitude, opening_time, closing_time)
WHERE NOT EXISTS (
    SELECT 1 FROM restaurants existing WHERE lower(existing.name) = lower(seed.name)
);

INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
SELECT seed.menu_name, seed.description, 'MAIN_COURSE', 0.0, r.id, true
FROM (VALUES
    ('Burger Barn', 'House burgers', 'Burgers grilled fresh to order'),
    ('Momo House', 'Momo favorites', 'Steamed and pan-fried dumplings'),
    ('Sweet Slice Bakery', 'Cakes and desserts', 'Freshly baked cakes and pastries'),
    ('Paratha & Thali Kitchen', 'Indian meals', 'Parathas, thalis and comfort food'),
    ('Wakad Burger Club', 'Category favorites', 'Signature burgers'),
    ('Slice House Pizza', 'Category favorites', 'Signature pizzas'),
    ('Pizza Yard', 'Category favorites', 'Signature pizzas'),
    ('Cake Studio', 'Category favorites', 'Celebration cakes'),
    ('Dumpling Corner', 'Category favorites', 'Momos and dumplings')
) AS seed(restaurant_name, menu_name, description)
JOIN restaurants r ON lower(r.name) = lower(seed.restaurant_name)
WHERE NOT EXISTS (
    SELECT 1 FROM menus existing
    WHERE existing.restaurant_id = r.id AND existing.name = seed.menu_name
);

INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
SELECT 'Burger Combos', 'Burger meals paired with popular sides', 'COMBO', 0.0, r.id, true
FROM restaurants r
WHERE r.name = 'Burger Barn'
AND NOT EXISTS (
    SELECT 1 FROM menus existing
    WHERE existing.restaurant_id = r.id AND existing.name = 'Burger Combos'
);

INSERT INTO dishes (name, description, image, price, menu_id, available)
SELECT seed.name, seed.description, seed.image, seed.price, m.id, true
FROM (VALUES
    ('Burger Barn', 'House burgers', 'Classic Veg Burger', 'Crispy veggie patty, lettuce and house sauce', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80', 179),
    ('Burger Barn', 'House burgers', 'Chicken Burger', 'Grilled chicken, lettuce and smoky mayo', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80', 229),
    ('Burger Barn', 'House burgers', 'Paneer Burger', 'Spiced paneer patty with fresh vegetables', 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=900&q=80', 199),
    ('Momo House', 'Momo favorites', 'Steamed Veg Momo', 'Vegetable-filled dumplings served with chilli chutney', 'veg_momo.jpg', 159),
    ('Momo House', 'Momo favorites', 'Chicken Momo', 'Juicy chicken dumplings with house chutney', 'chicken_momo.jpg', 189),
    ('Momo House', 'Momo favorites', 'Fried Paneer Momo', 'Crispy dumplings filled with seasoned paneer', 'paneer_momo.jpg', 179),
    ('Sweet Slice Bakery', 'Cakes and desserts', 'Chocolate Cake', 'Rich chocolate sponge with ganache', 'chocolate_cake.jpg', 249),
    ('Sweet Slice Bakery', 'Cakes and desserts', 'Black Forest Cake', 'Chocolate sponge, cream and cherries', 'black_forest_cake.jpg', 269),
    ('Sweet Slice Bakery', 'Cakes and desserts', 'Red Velvet Cake', 'Soft red velvet sponge with cream cheese frosting', 'red_velvet_cake.jpg', 279),
    ('Paratha & Thali Kitchen', 'Indian meals', 'Aloo Paratha', 'Whole-wheat flatbread stuffed with spiced potato', 'aloo_paratha.jpg', 129),
    ('Paratha & Thali Kitchen', 'Indian meals', 'Paneer Paratha', 'Whole-wheat flatbread stuffed with seasoned paneer', 'https://images.unsplash.com/photo-1683533761804-5fc12be0f684?auto=format&fit=crop&w=900&q=80', 159),
    ('Paratha & Thali Kitchen', 'Indian meals', 'North Indian Thali', 'Seasonal curry, dal, rice, roti and sides', 'north_indian_thali.jpg', 279),
    ('Paratha & Thali Kitchen', 'Indian meals', 'Veg Thali', 'Daily vegetables, dal, rice, roti and salad', 'veg_thali.jpg', 239),
    ('Paratha & Thali Kitchen', 'Indian meals', 'Dal Khichdi', 'Comforting rice and lentils tempered with spices', 'dal_khichdi.jpg', 199)
) AS seed(restaurant_name, menu_name, name, description, image, price)
JOIN restaurants r ON lower(r.name) = lower(seed.restaurant_name)
JOIN menus m ON m.restaurant_id = r.id AND m.name = seed.menu_name
WHERE NOT EXISTS (
    SELECT 1 FROM dishes existing
    WHERE existing.menu_id = m.id AND lower(existing.name) = lower(seed.name)
);

INSERT INTO dishes (name, description, image, price, menu_id, available)
SELECT seed.name, seed.description, seed.image, seed.price, m.id, true
FROM (VALUES
    ('Burger + Pizza Combo', 'A juicy burger served with a cheesy pizza to share', 'https://images.unsplash.com/photo-1662186342592-5b1236e95a4e?auto=format&fit=crop&w=900&q=80', 449),
    ('Burger + Fries Combo', 'A juicy burger with a side of golden fries', 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=900&q=80', 299),
    ('Burger + Fries + Coke Meal', 'A juicy burger, golden fries and a chilled cola', 'https://images.unsplash.com/photo-1763689389824-dd2cea2e5772?auto=format&fit=crop&w=900&q=80', 349)
) AS seed(name, description, image, price)
JOIN restaurants r ON r.name = 'Burger Barn'
JOIN menus m ON m.restaurant_id = r.id AND m.name = 'Burger Combos'
WHERE NOT EXISTS (
    SELECT 1 FROM dishes existing
    WHERE existing.menu_id = m.id AND lower(existing.name) = lower(seed.name)
);

INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
SELECT 'Paratha Combos', 'Value meals with paratha and traditional sides', 'COMBO', 0.0, r.id, true
FROM restaurants r
WHERE r.name IN ('Aroma''s Hyderabad House', 'Paratha & Thali Kitchen')
AND NOT EXISTS (
    SELECT 1 FROM menus existing
    WHERE existing.restaurant_id = r.id AND existing.name = 'Paratha Combos'
);

INSERT INTO dishes (name, description, image, price, menu_id, available)
SELECT seed.name, seed.description, seed.image, seed.price, m.id, true
FROM (VALUES
    ('Aroma''s Hyderabad House', 'Aloo Paratha Combo', 'Two aloo parathas served with curd, pickle and masala chai', 'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=900&q=80', 229),
    ('Paratha & Thali Kitchen', 'Aloo Paratha Combo', 'Two aloo parathas served with curd, pickle and masala chai', 'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=900&q=80', 229),
    ('Aroma''s Hyderabad House', 'Paneer Paratha Combo', 'Two paneer parathas served with raita and pickle', 'https://images.unsplash.com/photo-1683533761804-5fc12be0f684?auto=format&fit=crop&w=900&q=80', 279),
    ('Paratha & Thali Kitchen', 'Paneer Paratha Combo', 'Two paneer parathas served with raita and pickle', 'https://images.unsplash.com/photo-1683533761804-5fc12be0f684?auto=format&fit=crop&w=900&q=80', 279)
) AS seed(restaurant_name, name, description, image, price)
JOIN restaurants r ON lower(r.name) = lower(seed.restaurant_name)
JOIN menus m ON m.restaurant_id = r.id AND m.name = 'Paratha Combos'
WHERE NOT EXISTS (
    SELECT 1 FROM dishes existing
    WHERE existing.menu_id = m.id AND lower(existing.name) = lower(seed.name)
);

INSERT INTO menus (name, description, item_type, price, restaurant_id, available)
SELECT 'Category favorites', 'Popular dishes across our food categories', 'MAIN_COURSE', 0.0, r.id, true
FROM restaurants r
WHERE r.name IN (
    'Aroma''s Hyderabad House', 'Around the World at Grand Tamanna', 'Blue Ridge Bistro',
    'Swarashtra Restaurant', 'The Deccan Tiffin Room', 'Tandoor & Thyme', 'Maratha Spice Kitchen',
    'Wok This Way', 'Little Italy Oven', 'Curry Leaf Express', 'Pune Street Bites',
    'Wakad Burger Club', 'Slice House Pizza', 'Pizza Yard', 'Cake Studio', 'Dumpling Corner'
)
AND NOT EXISTS (
    SELECT 1 FROM menus existing
    WHERE existing.restaurant_id = r.id AND existing.name = 'Category favorites'
);

INSERT INTO dishes (name, description, image, price, menu_id, available)
SELECT seed.name, seed.description, seed.image, seed.price, m.id, true
FROM (VALUES
    ('Aroma''s Hyderabad House', 'Aloo Paratha', 'Whole-wheat flatbread stuffed with spiced potato', 'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=900&q=80', 129),
    ('Aroma''s Hyderabad House', 'Paneer Paratha', 'Whole-wheat flatbread stuffed with seasoned paneer', 'https://images.unsplash.com/photo-1683533761804-5fc12be0f684?auto=format&fit=crop&w=900&q=80', 159),
    ('Around the World at Grand Tamanna', 'Grand Tamanna Burger', 'Grilled patty with lettuce and house sauce', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80', 249),
    ('Around the World at Grand Tamanna', 'Grand Tamanna Margherita Pizza', 'Tomato, mozzarella and fresh basil', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 319),
    ('Around the World at Grand Tamanna', 'Chocolate Cake', 'Rich chocolate sponge cake with ganache', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', 249),
    ('Around the World at Grand Tamanna', 'Chicken Momo', 'Juicy chicken dumplings with house chutney', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80', 189),
    ('Around the World at Grand Tamanna', 'Chicken Biryani', 'Fragrant basmati rice layered with spiced chicken', 'https://images.unsplash.com/photo-1710091691780-c7eb0dc50cf8?auto=format&fit=crop&w=900&q=80', 319),
    ('Blue Ridge Bistro', 'Bistro Veg Burger', 'Crispy veggie burger with lettuce and house sauce', 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=900&q=80', 189),
    ('Blue Ridge Bistro', 'Cafe Garden Pizza', 'Garden vegetables and mozzarella on a crisp crust', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 299),
    ('Blue Ridge Bistro', 'Cafe Chocolate Cake', 'Chocolate cake slice finished with cream', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', 219),
    ('Swarashtra Restaurant', 'Maharashtrian Thali', 'Regional meal with bhakri, vegetables, dal and rice', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 269),
    ('Swarashtra Restaurant', 'Dal Khichdi', 'Rice and lentils cooked together with gentle spices', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 199),
    ('The Deccan Tiffin Room', 'South Indian Thali', 'Rice, seasonal vegetables, sambar, rasam and sides', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 249),
    ('The Deccan Tiffin Room', 'Dal Khichdi', 'Comforting rice and lentils tempered with spices', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 189),
    ('Tandoor & Thyme', 'Aloo Paratha', 'Whole-wheat flatbread stuffed with spiced potato', 'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=900&q=80', 129),
    ('Tandoor & Thyme', 'Paneer Paratha', 'Whole-wheat flatbread filled with seasoned paneer', 'https://images.unsplash.com/photo-1683533761804-5fc12be0f684?auto=format&fit=crop&w=900&q=80', 159),
    ('Tandoor & Thyme', 'Chicken Biryani', 'Aromatic basmati rice with tandoori chicken', 'https://images.unsplash.com/photo-1710091691780-c7eb0dc50cf8?auto=format&fit=crop&w=900&q=80', 329),
    ('Tandoor & Thyme', 'North Indian Thali', 'Curry, dal, rice, roti and seasonal sides', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 279),
    ('Tandoor & Thyme', 'Dal Khichdi', 'Homestyle rice and lentils finished with ghee', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 199),
    ('Maratha Spice Kitchen', 'Aloo Paratha', 'Maharashtrian-style potato stuffed flatbread', 'https://images.unsplash.com/photo-1788538397295-41114c76044d?auto=format&fit=crop&w=900&q=80', 129),
    ('Maratha Spice Kitchen', 'Maharashtrian Thali', 'Traditional meal with bhakri, vegetables and dal', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 259),
    ('Maratha Spice Kitchen', 'Dal Khichdi', 'Rice and lentils simmered with Maharashtrian spices', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 189),
    ('Wok This Way', 'Veg Momo', 'Steamed vegetable dumplings with chilli dip', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80', 159),
    ('Little Italy Oven', 'Chocolate Cake', 'Chocolate sponge with ganache and cream', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', 239),
    ('Curry Leaf Express', 'South Indian Thali', 'Rice, seasonal vegetables, sambar and rasam', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80', 239),
    ('Curry Leaf Express', 'Dal Khichdi', 'Comforting rice and lentils with curry leaf tempering', 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', 189),
    ('Pune Street Bites', 'Street Style Burger', 'Crispy street-style burger with spicy sauce', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=80', 149),
    ('Pune Street Bites', 'Fried Momo', 'Crispy dumplings served with chilli chutney', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80', 169),
    ('Wakad Burger Club', 'Wakad Smash Burger', 'Double smash patty with pickles and signature sauce', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=80', 259),
    ('Slice House Pizza', 'Classic Margherita Pizza', 'Tomato, mozzarella and fresh basil on thin crust', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 299),
    ('Pizza Yard', 'Farmhouse Pizza', 'Bell peppers, onion, mushrooms and mozzarella', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 349),
    ('Cake Studio', 'Chocolate Truffle Cake', 'Moist chocolate layers coated with truffle ganache', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', 299),
    ('Dumpling Corner', 'Steamed Veg Momo', 'Steamed vegetable dumplings with spicy chutney', 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80', 149)
) AS seed(restaurant_name, name, description, image, price)
JOIN restaurants r ON lower(r.name) = lower(seed.restaurant_name)
JOIN menus m ON m.restaurant_id = r.id AND m.name = 'Category favorites'
WHERE NOT EXISTS (
    SELECT 1 FROM dishes existing
    WHERE existing.menu_id = m.id AND lower(existing.name) = lower(seed.name)
);
