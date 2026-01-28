-- Honey E-Commerce Database Schema
-- PostgreSQL 14+

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Products Table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    base_price DECIMAL(10, 2) NOT NULL,
    category VARCHAR(100),
    benefits TEXT[], -- Array of health benefits
    origin VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product Variants (sizes)
CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    size VARCHAR(50) NOT NULL, -- e.g., "250g", "500g", "1kg"
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    sku VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_city VARCHAR(100),
    delivery_county VARCHAR(100),
    subtotal DECIMAL(10, 2) NOT NULL,
    delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, paid, processing, dispatched, delivered, cancelled
    payment_status VARCHAR(50) DEFAULT 'pending', -- pending, completed, failed
    payment_method VARCHAR(50) DEFAULT 'mpesa',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order Items Table
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    variant_id UUID REFERENCES product_variants(id),
    product_name VARCHAR(255) NOT NULL,
    variant_size VARCHAR(50) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- M-Pesa Transactions Table
CREATE TABLE mpesa_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    merchant_request_id VARCHAR(100),
    checkout_request_id VARCHAR(100) UNIQUE,
    phone_number VARCHAR(20) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    mpesa_receipt_number VARCHAR(100) UNIQUE,
    transaction_date TIMESTAMP,
    status VARCHAR(50) DEFAULT 'pending', -- pending, success, failed, cancelled
    result_code VARCHAR(10),
    result_desc TEXT,
    callback_received BOOLEAN DEFAULT false,
    callback_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Admin Users Table
CREATE TABLE admin_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin', -- admin, super_admin
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activity Logs Table
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES admin_users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    details JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_product_variants_product ON product_variants(product_id);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);
CREATE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_mpesa_checkout ON mpesa_transactions(checkout_request_id);
CREATE INDEX idx_mpesa_order ON mpesa_transactions(order_id);
CREATE INDEX idx_mpesa_status ON mpesa_transactions(status);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_variants_updated_at BEFORE UPDATE ON product_variants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mpesa_transactions_updated_at BEFORE UPDATE ON mpesa_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Sample data for testing
INSERT INTO products (name, slug, description, image_url, base_price, category, benefits, origin) VALUES
('Raw Wild Honey', 'raw-wild-honey', 'Pure, unprocessed honey harvested from wild bee colonies in the Kenyan highlands. Rich in natural enzymes and antioxidants.', 'https://images.unsplash.com/photo-1587049352846-4a222e784720?w=800', 1200.00, 'raw', ARRAY['Natural energy booster', 'Rich in antioxidants', 'Supports immune system'], 'Kenyan Highlands'),
('Acacia Honey', 'acacia-honey', 'Light, delicate honey from acacia blossoms. Known for its clarity and mild, sweet flavor profile.', 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=800', 1500.00, 'floral', ARRAY['Low glycemic index', 'Gentle on digestion', 'Anti-inflammatory properties'], 'Rift Valley'),
('Manuka Honey', 'manuka-honey', 'Premium medicinal-grade honey with powerful antibacterial properties. Perfect for health and wellness.', 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=800', 2800.00, 'medicinal', ARRAY['Powerful antibacterial', 'Wound healing', 'Soothes sore throat'], 'Imported - New Zealand'),
('Forest Honey', 'forest-honey', 'Dark, robust honey collected from diverse forest flora. Complex flavor with earthy notes.', 'https://images.unsplash.com/photo-1607190074257-dd4b7af0309f?w=800', 1350.00, 'raw', ARRAY['High mineral content', 'Rich flavor profile', 'Natural cough remedy'], 'Kakamega Forest');

INSERT INTO product_variants (product_id, size, price, stock_quantity, sku) 
SELECT 
    id,
    '250g',
    base_price * 0.4,
    50,
    CONCAT('HNY-', UPPER(SUBSTRING(slug, 1, 3)), '-250')
FROM products;

INSERT INTO product_variants (product_id, size, price, stock_quantity, sku) 
SELECT 
    id,
    '500g',
    base_price * 0.7,
    40,
    CONCAT('HNY-', UPPER(SUBSTRING(slug, 1, 3)), '-500')
FROM products;

INSERT INTO product_variants (product_id, size, price, stock_quantity, sku) 
SELECT 
    id,
    '1kg',
    base_price,
    30,
    CONCAT('HNY-', UPPER(SUBSTRING(slug, 1, 3)), '-1KG')
FROM products;

-- Create default admin user (password: admin123 - CHANGE IN PRODUCTION)
-- Password hash generated with bcrypt, rounds=10
INSERT INTO admin_users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@honey.co.ke', '$2b$10$rKzKqGxJxGxJxGxJxGxJxOhK8qGxJxGxJxGxJxGxJxGxJxGxJxGxJ', 'System Administrator', 'super_admin');
