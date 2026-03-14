require("dotenv/config");

const pool = require("./index");
const { hashPassword } = require("../services/auth.service");

const { createWarehouse } = require("../services/warehouse.service");
const { createLocation } = require("../services/location.service");
const { createCategory } = require("../services/category.service");
const { createUOM } = require("../services/uom.service");
const { createProduct } = require("../services/product.service");
const { createSupplier } = require("../services/supplier.service");
const { createCustomer } = require("../services/customer.service");
const {
  createReceipt,
  addReceiptItem,
  updateReceiptStatus,
  validateReceipt,
} = require("../services/receipt.service");
const {
  createTransfer,
  addTransferItem,
  updateTransferStatus,
  validateTransfer,
} = require("../services/transfer.service");
const {
  createDelivery,
  addDeliveryItem,
  updateDeliveryStatus,
  validateDelivery,
} = require("../services/delivery.service");
const {
  createAdjustment,
  addAdjustmentItem,
  updateAdjustmentStatus,
  validateAdjustment,
} = require("../services/adjustment.service");

async function seed() {
  console.log("Starting seed...");

  // 1) Warehouses
  const mainWarehouse = await createWarehouse({
    warehouse_name: "Main Warehouse",
    short_code: "MAIN",
    address: "123 Warehouse St",
  });
  const secondaryWarehouse = await createWarehouse({
    warehouse_name: "Secondary Warehouse",
    short_code: "SEC",
    address: "456 Storage Ave",
  });

  // 2) Locations
  await createLocation({ warehouse_id: 1, location_name: "Rack A", short_code: "RA" });
  await createLocation({ warehouse_id: 1, location_name: "Rack B", short_code: "RB" });
  await createLocation({ warehouse_id: 1, location_name: "Cold Storage", short_code: "CS" });
  await createLocation({ warehouse_id: 2, location_name: "Zone 1", short_code: "Z1" });
  await createLocation({ warehouse_id: 2, location_name: "Zone 2", short_code: "Z2" });

  // 3) Categories
  const electronics = await createCategory({
    category_name: "Electronics",
    description: "Electronic devices and components",
  });
  const furniture = await createCategory({
    category_name: "Furniture",
    description: "Office and warehouse furniture",
  });
  const consumables = await createCategory({
    category_name: "Consumables",
    description: "Day-to-day consumable items",
  });

  // 4) UOM
  const piece = await createUOM({ unit_name: "Piece", abbreviation: "pcs" });
  const box = await createUOM({ unit_name: "Box", abbreviation: "box" });

  // 5) Products (10)
  const productsToCreate = [
    {
      name: "Barcode Scanner",
      sku: "PROD-001",
      description: "Handheld scanner",
      category_id: electronics.category_id,
      uom_id: piece.uom_id,
      unit_cost: 120,
      reorder_level: 10,
    },
    {
      name: "Thermal Printer",
      sku: "PROD-002",
      description: "Shipping label printer",
      category_id: electronics.category_id,
      uom_id: piece.uom_id,
      unit_cost: 250,
      reorder_level: 8,
    },
    {
      name: "Office Chair",
      sku: "PROD-003",
      description: "Ergonomic chair",
      category_id: furniture.category_id,
      uom_id: piece.uom_id,
      unit_cost: 180,
      reorder_level: 6,
    },
    {
      name: "Work Table",
      sku: "PROD-004",
      description: "Assembly table",
      category_id: furniture.category_id,
      uom_id: piece.uom_id,
      unit_cost: 320,
      reorder_level: 5,
    },
    {
      name: "Packaging Tape",
      sku: "PROD-005",
      description: "Heavy duty tape",
      category_id: consumables.category_id,
      uom_id: box.uom_id,
      unit_cost: 60,
      reorder_level: 20,
    },
    {
      name: "USB Cable",
      sku: "PROD-006",
      description: "Type-C cable",
      category_id: electronics.category_id,
      uom_id: box.uom_id,
      unit_cost: 70,
      reorder_level: 15,
    },
    {
      name: "Storage Bin",
      sku: "PROD-007",
      description: "Plastic storage bin",
      category_id: furniture.category_id,
      uom_id: piece.uom_id,
      unit_cost: 95,
      reorder_level: 12,
    },
    {
      name: "Safety Gloves",
      sku: "PROD-008",
      description: "Industrial gloves",
      category_id: consumables.category_id,
      uom_id: box.uom_id,
      unit_cost: 55,
      reorder_level: 18,
    },
    {
      name: "Router",
      sku: "PROD-009",
      description: "Warehouse network router",
      category_id: electronics.category_id,
      uom_id: piece.uom_id,
      unit_cost: 410,
      reorder_level: 7,
    },
    {
      name: "Pallet Jack",
      sku: "PROD-010",
      description: "Manual pallet jack",
      category_id: furniture.category_id,
      uom_id: piece.uom_id,
      unit_cost: 500,
      reorder_level: 5,
    },
  ];

  for (const product of productsToCreate) {
    await createProduct(product);
  }

  // 6) Suppliers
  await createSupplier({
    supplier_name: "Alpha Suppliers",
    contact_email: "alpha@supply.com",
    phone: "9000000001",
  });
  await createSupplier({
    supplier_name: "Beta Traders",
    contact_email: "beta@trade.com",
    phone: "9000000002",
  });

  // 7) Customers
  await createCustomer({
    customer_name: "Acme Corp",
    email: "acme@corp.com",
    phone: "9000000003",
  });
  await createCustomer({
    customer_name: "Global Retail",
    email: "global@retail.com",
    phone: "9000000004",
  });

  // 8) Users (direct insert)
  const adminHash = await hashPassword("Admin@123");
  const operatorHash = await hashPassword("Op@12345");

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)`,
    ["Admin User", "admin@demo.com", adminHash, "admin"]
  );

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)`,
    ["Operator One", "operator@demo.com", operatorHash, "warehouse_staff"]
  );

  // 9) Receipt flow
  const receipt = await createReceipt({
    supplier_id: 1,
    warehouse_id: 1,
    created_by: 1,
  });

  for (const productId of [1, 2, 3, 4, 5]) {
    await addReceiptItem(receipt.receipt_id, {
      product_id: productId,
      location_id: 1,
      quantity: 50,
      unit_cost: 100,
    });
  }

  await updateReceiptStatus(receipt.receipt_id, "waiting");
  await updateReceiptStatus(receipt.receipt_id, "ready");
  await validateReceipt(receipt.receipt_id, 1);

  // 10) Transfer flow
  const transfer = await createTransfer({
    from_location_id: 1,
    to_location_id: 2,
    created_by: 1,
  });

  await addTransferItem(transfer.transfer_id, { product_id: 1, quantity: 10 });
  await addTransferItem(transfer.transfer_id, { product_id: 2, quantity: 10 });
  await updateTransferStatus(transfer.transfer_id, "waiting");
  await updateTransferStatus(transfer.transfer_id, "ready");
  await validateTransfer(transfer.transfer_id, 1);

  // 11) Delivery flow
  const delivery = await createDelivery({
    customer_id: 1,
    warehouse_id: 1,
    delivery_type: "standard",
    created_by: 1,
  });

  await addDeliveryItem(delivery.delivery_id, {
    product_id: 1,
    location_id: 2,
    quantity: 5,
  });
  await addDeliveryItem(delivery.delivery_id, {
    product_id: 2,
    location_id: 2,
    quantity: 5,
  });
  await updateDeliveryStatus(delivery.delivery_id, "waiting");
  await updateDeliveryStatus(delivery.delivery_id, "ready");
  await validateDelivery(delivery.delivery_id, 1);

  // 12) Adjustment flow
  const adjustment = await createAdjustment({
    location_id: 1,
    reason: "Monthly physical count",
    created_by: 1,
  });

  await addAdjustmentItem(adjustment.adjustment_id, {
    product_id: 3,
    counted_quantity: 45,
  });
  await addAdjustmentItem(adjustment.adjustment_id, {
    product_id: 4,
    counted_quantity: 45,
  });
  await updateAdjustmentStatus(adjustment.adjustment_id, "waiting");
  await updateAdjustmentStatus(adjustment.adjustment_id, "ready");
  await validateAdjustment(adjustment.adjustment_id, 1);

  const summaryResult = await pool.query(`
    SELECT p.name, p.sku, l.location_name, cs.on_hand, cs.free_to_use
    FROM current_stock cs
    JOIN products p ON p.product_id = cs.product_id
    JOIN locations l ON l.location_id = cs.location_id
    ORDER BY p.name, l.location_name
  `);

  console.table(summaryResult.rows);
  console.log("Seed completed successfully.");
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
