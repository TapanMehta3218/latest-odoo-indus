BEGIN;

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('inventory_manager', 'warehouse_staff', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_otp (
    otp_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    otp_code VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE product_categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE units_of_measure (
    uom_id SERIAL PRIMARY KEY,
    unit_name VARCHAR(50) UNIQUE NOT NULL,
    abbreviation VARCHAR(10)
);

CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    category_id INT REFERENCES product_categories(category_id),
    uom_id INT REFERENCES units_of_measure(uom_id),
    unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    reorder_level INT NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE warehouses (
    warehouse_id SERIAL PRIMARY KEY,
    warehouse_name VARCHAR(100) NOT NULL,
    short_code VARCHAR(20) UNIQUE,
    address TEXT
);

CREATE TABLE locations (
    location_id SERIAL PRIMARY KEY,
    warehouse_id INT NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE CASCADE,
    location_name VARCHAR(100) NOT NULL,
    short_code VARCHAR(20),
    UNIQUE (warehouse_id, short_code)
);

CREATE TABLE suppliers (
    supplier_id SERIAL PRIMARY KEY,
    supplier_name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(150),
    phone VARCHAR(20)
);

CREATE TABLE customers (
    customer_id SERIAL PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(20)
);

CREATE TABLE receipts (
    receipt_id SERIAL PRIMARY KEY,
    reference_number VARCHAR(50) UNIQUE,
    supplier_id INT NOT NULL REFERENCES suppliers(supplier_id),
    warehouse_id INT NOT NULL REFERENCES warehouses(warehouse_id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('draft', 'waiting', 'ready', 'done', 'canceled')),
    scheduled_at TIMESTAMP,
    created_by INT NOT NULL REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE receipt_items (
    receipt_item_id SERIAL PRIMARY KEY,
    receipt_id INT NOT NULL REFERENCES receipts(receipt_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    location_id INT REFERENCES locations(location_id),
    unit_cost NUMERIC(10,2) DEFAULT 0,
    quantity INT NOT NULL
);

CREATE TABLE deliveries (
    delivery_id SERIAL PRIMARY KEY,
    reference_number VARCHAR(50) UNIQUE,
    customer_id INT NOT NULL REFERENCES customers(customer_id),
    warehouse_id INT NOT NULL REFERENCES warehouses(warehouse_id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('draft', 'waiting', 'ready', 'done', 'canceled')),
    scheduled_at TIMESTAMP,
    delivery_type VARCHAR(50) CHECK (delivery_type IN ('standard', 'express', 'internal')),
    created_by INT NOT NULL REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE delivery_items (
    delivery_item_id SERIAL PRIMARY KEY,
    delivery_id INT NOT NULL REFERENCES deliveries(delivery_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    location_id INT REFERENCES locations(location_id),
    quantity INT NOT NULL
);

CREATE TABLE internal_transfers (
    transfer_id SERIAL PRIMARY KEY,
    reference_number VARCHAR(50) UNIQUE,
    from_location_id INT NOT NULL REFERENCES locations(location_id),
    to_location_id INT NOT NULL REFERENCES locations(location_id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('draft', 'waiting', 'ready', 'done', 'canceled')),
    created_by INT NOT NULL REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transfer_items (
    transfer_item_id SERIAL PRIMARY KEY,
    transfer_id INT NOT NULL REFERENCES internal_transfers(transfer_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    quantity INT NOT NULL
);

CREATE TABLE stock_adjustments (
    adjustment_id SERIAL PRIMARY KEY,
    reference_number VARCHAR(50) UNIQUE,
    location_id INT NOT NULL REFERENCES locations(location_id),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'waiting', 'ready', 'done', 'canceled')),
    created_by INT NOT NULL REFERENCES users(user_id),
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE adjustment_items (
    adjustment_item_id SERIAL PRIMARY KEY,
    adjustment_id INT NOT NULL REFERENCES stock_adjustments(adjustment_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    counted_quantity INT NOT NULL CHECK (counted_quantity >= 0),
    system_quantity INT NOT NULL CHECK (system_quantity >= 0)
);

CREATE TABLE stock_ledger (
    ledger_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(product_id),
    location_id INT REFERENCES locations(location_id),
    from_location_id INT REFERENCES locations(location_id),
    to_location_id INT REFERENCES locations(location_id),
    movement_type VARCHAR(50) NOT NULL CHECK (
        movement_type IN ('receipt', 'delivery', 'internal_transfer', 'adjustment')
    ),
    reference_type VARCHAR(50) CHECK (
        reference_type IN ('receipts', 'deliveries', 'internal_transfers', 'stock_adjustments')
    ),
    reference_id INT NOT NULL,
    quantity_change INT NOT NULL,
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE stock_reservations (
    reservation_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(product_id),
    location_id INT NOT NULL REFERENCES locations(location_id),
    delivery_id INT NOT NULL REFERENCES deliveries(delivery_id) ON DELETE CASCADE,
    reserved_qty INT NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE VIEW current_stock AS
SELECT
    sl.product_id,
    sl.location_id,
    SUM(sl.quantity_change) AS on_hand,
    SUM(sl.quantity_change) - COALESCE(res.reserved, 0) AS free_to_use
FROM stock_ledger sl
LEFT JOIN (
    SELECT product_id, location_id, SUM(reserved_qty) AS reserved
    FROM stock_reservations
    GROUP BY product_id, location_id
) res USING (product_id, location_id)
GROUP BY sl.product_id, sl.location_id, res.reserved;

-- Constraints
ALTER TABLE locations ADD CONSTRAINT uq_location_name_per_warehouse UNIQUE (warehouse_id, location_name);
ALTER TABLE internal_transfers ADD CONSTRAINT chk_transfer_locations CHECK (from_location_id <> to_location_id);
ALTER TABLE receipt_items ADD CONSTRAINT chk_receipt_qty CHECK (quantity > 0);
ALTER TABLE delivery_items ADD CONSTRAINT chk_delivery_qty CHECK (quantity > 0);
ALTER TABLE transfer_items ADD CONSTRAINT chk_transfer_qty CHECK (quantity > 0);
ALTER TABLE stock_ledger ADD CONSTRAINT chk_ledger_qty CHECK (quantity_change <> 0);

CREATE SEQUENCE IF NOT EXISTS seq_receipt_ref START 1;
CREATE SEQUENCE IF NOT EXISTS seq_delivery_ref START 1;
CREATE SEQUENCE IF NOT EXISTS seq_transfer_ref START 1;
CREATE SEQUENCE IF NOT EXISTS seq_adjustment_ref START 1;

-- Indexes
CREATE INDEX ON stock_ledger(product_id, from_location_id, created_at);
CREATE INDEX ON stock_ledger(product_id, to_location_id, created_at);
CREATE INDEX ON stock_ledger(created_at);
CREATE INDEX ON stock_ledger(movement_type, created_at);
CREATE INDEX ON stock_ledger(reference_type, reference_id);
CREATE INDEX ON products(sku);
CREATE INDEX ON locations(warehouse_id, location_name);
CREATE INDEX ON receipts(status, created_at);
CREATE INDEX ON deliveries(status, created_at);
CREATE INDEX ON internal_transfers(status, created_at);
CREATE INDEX ON stock_adjustments(status, created_at);
CREATE INDEX ON receipt_items(receipt_id);
CREATE INDEX ON delivery_items(delivery_id);
CREATE INDEX ON transfer_items(transfer_id);
CREATE INDEX ON adjustment_items(adjustment_id);
CREATE INDEX ON stock_reservations(product_id, location_id);
CREATE INDEX ON stock_reservations(delivery_id);

CREATE OR REPLACE FUNCTION notify_stock_changed()
RETURNS trigger AS $$
BEGIN
    PERFORM pg_notify(
        'stock_changed',
        json_build_object(
            'product_id', NEW.product_id,
            'location_id', NEW.location_id,
            'movement_type', NEW.movement_type,
            'reference_type', NEW.reference_type,
            'reference_id', NEW.reference_id,
            'quantity_change', NEW.quantity_change
        )::text
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER stock_ledger_notify
AFTER INSERT ON stock_ledger
FOR EACH ROW EXECUTE FUNCTION notify_stock_changed();

COMMIT;
