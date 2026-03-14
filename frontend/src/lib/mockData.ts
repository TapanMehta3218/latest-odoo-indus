// CoreInventory — Mock Data Layer

export type Status = "draft" | "waiting" | "ready" | "done" | "canceled";

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  image_url?: string;
  total_stock: number;
  reserved: number;
  available: number;
  low_stock_threshold: number;
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  product_sku: string;
  product_name: string;
  quantity: number;
  type: "INCOMING" | "OUTGOING" | "TRANSFER_OUT" | "TRANSFER_IN" | "ADJUSTMENT";
  reference: string;
  location: string;
  user: string;
}

export interface StockEntry {
  product_id: string;
  product_sku: string;
  product_name: string;
  location: string;
  warehouse: string;
  quantity: number;
  reserved: number;
  available: number;
}

export interface Receipt {
  id: string;
  reference: string;
  supplier: string;
  status: Status;
  items: number;
  total_value: number;
  created_at: string;
  updated_at: string;
}

export interface Delivery {
  id: string;
  reference: string;
  customer: string;
  status: Status;
  items: number;
  total_value: number;
  created_at: string;
}

export interface Transfer {
  id: string;
  reference: string;
  from_location: string;
  to_location: string;
  status: Status;
  items: number;
  created_at: string;
}

export interface Adjustment {
  id: string;
  reference: string;
  reason: string;
  status: Status;
  items: number;
  created_at: string;
}

export interface KPI {
  label: string;
  value: string | number;
  delta: number;
  unit?: string;
  trend: "up" | "down" | "neutral";
}

// ─── Products ────────────────────────────────────────────────
export const mockProducts: Product[] = [
  { id: "p1", sku: "SKU-0001", name: "Wireless Headphones Pro", category: "Electronics", unit: "pcs", price: 249.99, total_stock: 1240, reserved: 120, available: 1120, low_stock_threshold: 50 },
  { id: "p2", sku: "SKU-0002", name: "Ergonomic Office Chair", category: "Furniture", unit: "pcs", price: 599.00, total_stock: 85, reserved: 12, available: 73, low_stock_threshold: 20 },
  { id: "p3", sku: "SKU-0003", name: "USB-C Hub 7-Port", category: "Electronics", unit: "pcs", price: 49.99, total_stock: 3400, reserved: 280, available: 3120, low_stock_threshold: 100 },
  { id: "p4", sku: "SKU-0004", name: "Mechanical Keyboard TKL", category: "Electronics", unit: "pcs", price: 179.00, total_stock: 22, reserved: 5, available: 17, low_stock_threshold: 30 },
  { id: "p5", sku: "SKU-0005", name: "Standing Desk Frame", category: "Furniture", unit: "pcs", price: 489.00, total_stock: 140, reserved: 18, available: 122, low_stock_threshold: 25 },
  { id: "p6", sku: "SKU-0006", name: "27\" 4K Monitor", category: "Electronics", unit: "pcs", price: 699.00, total_stock: 560, reserved: 45, available: 515, low_stock_threshold: 30 },
  { id: "p7", sku: "SKU-0007", name: "Cable Management Kit", category: "Accessories", unit: "set", price: 24.99, total_stock: 8200, reserved: 0, available: 8200, low_stock_threshold: 200 },
  { id: "p8", sku: "SKU-0008", name: "Webcam 1080p Auto-Focus", category: "Electronics", unit: "pcs", price: 129.00, total_stock: 18, reserved: 8, available: 10, low_stock_threshold: 25 },
];

// ─── Stock Ledger ────────────────────────────────────────────
export const mockLedger: LedgerEntry[] = [
  { id: "l1",  timestamp: "2026-03-14 09:41:22", product_sku: "SKU-0001", product_name: "Wireless Headphones Pro",  quantity: +500, type: "INCOMING",     reference: "RECP-2024-0041", location: "WH-A / Zone 1", user: "admin" },
  { id: "l2",  timestamp: "2026-03-14 09:38:05", product_sku: "SKU-0003", product_name: "USB-C Hub 7-Port",         quantity: -100, type: "OUTGOING",     reference: "DELV-2024-0088", location: "WH-A / Zone 2", user: "ops" },
  { id: "l3",  timestamp: "2026-03-14 08:55:14", product_sku: "SKU-0006", product_name: "27\" 4K Monitor",          quantity: +200, type: "INCOMING",     reference: "RECP-2024-0040", location: "WH-B / Zone 3", user: "admin" },
  { id: "l4",  timestamp: "2026-03-14 08:22:47", product_sku: "SKU-0002", product_name: "Ergonomic Office Chair",   quantity:  -12, type: "OUTGOING",     reference: "DELV-2024-0087", location: "WH-A / Zone 1", user: "ops" },
  { id: "l5",  timestamp: "2026-03-13 17:04:09", product_sku: "SKU-0005", product_name: "Standing Desk Frame",      quantity:  -30, type: "TRANSFER_OUT", reference: "TRNF-2024-0011", location: "WH-A / Zone 1", user: "admin" },
  { id: "l6",  timestamp: "2026-03-13 17:04:09", product_sku: "SKU-0005", product_name: "Standing Desk Frame",      quantity:  +30, type: "TRANSFER_IN",  reference: "TRNF-2024-0011", location: "WH-B / Zone 1", user: "admin" },
  { id: "l7",  timestamp: "2026-03-13 14:31:58", product_sku: "SKU-0004", product_name: "Mechanical Keyboard TKL",  quantity:   -3, type: "ADJUSTMENT",   reference: "ADJ-2024-0009",  location: "WH-A / Zone 2", user: "ops" },
  { id: "l8",  timestamp: "2026-03-13 11:20:00", product_sku: "SKU-0008", product_name: "Webcam 1080p Auto-Focus",  quantity: +150, type: "INCOMING",     reference: "RECP-2024-0039", location: "WH-A / Zone 2", user: "admin" },
  { id: "l9",  timestamp: "2026-03-13 09:05:33", product_sku: "SKU-0007", product_name: "Cable Management Kit",     quantity: -500, type: "OUTGOING",     reference: "DELV-2024-0086", location: "WH-B / Zone 1", user: "ops" },
  { id: "l10", timestamp: "2026-03-12 16:45:12", product_sku: "SKU-0001", product_name: "Wireless Headphones Pro",  quantity:   -8, type: "ADJUSTMENT",   reference: "ADJ-2024-0008",  location: "WH-A / Zone 1", user: "admin" },
];

// ─── Receipts ─────────────────────────────────────────────────
export const mockReceipts: Receipt[] = [
  { id: "r1", reference: "RECP-2024-0041", supplier: "TechGlobe Ltd",     status: "done",    items: 3, total_value: 124950, created_at: "2026-03-14", updated_at: "2026-03-14" },
  { id: "r2", reference: "RECP-2024-0042", supplier: "OfficeWorld Inc",   status: "waiting", items: 2, total_value: 58400,  created_at: "2026-03-14", updated_at: "2026-03-14" },
  { id: "r3", reference: "RECP-2024-0043", supplier: "Fujitec Supplies",  status: "ready",   items: 5, total_value: 207300, created_at: "2026-03-13", updated_at: "2026-03-13" },
  { id: "r4", reference: "RECP-2024-0040", supplier: "BrightTech Co",     status: "done",    items: 1, total_value: 139800, created_at: "2026-03-13", updated_at: "2026-03-13" },
  { id: "r5", reference: "RECP-2024-0039", supplier: "VisionGear Ltd",    status: "done",    items: 2, total_value: 19350,  created_at: "2026-03-13", updated_at: "2026-03-13" },
  { id: "r6", reference: "RECP-2024-0038", supplier: "TechGlobe Ltd",     status: "draft",   items: 4, total_value: 0,      created_at: "2026-03-12", updated_at: "2026-03-12" },
];

// ─── Deliveries ───────────────────────────────────────────────
export const mockDeliveries: Delivery[] = [
  { id: "d1", reference: "DELV-2024-0088", customer: "Apex Corp",         status: "done",    items: 3, total_value: 14998, created_at: "2026-03-14" },
  { id: "d2", reference: "DELV-2024-0089", customer: "Nexus Solutions",   status: "ready",   items: 5, total_value: 43200, created_at: "2026-03-14" },
  { id: "d3", reference: "DELV-2024-0090", customer: "DataStream Co",     status: "waiting", items: 1, total_value: 599,   created_at: "2026-03-14" },
  { id: "d4", reference: "DELV-2024-0087", customer: "Metro Office",      status: "done",    items: 2, total_value: 7188,  created_at: "2026-03-13" },
  { id: "d5", reference: "DELV-2024-0086", customer: "CableTech Inc",     status: "done",    items: 1, total_value: 12495, created_at: "2026-03-13" },
  { id: "d6", reference: "DELV-2024-0091", customer: "Orion Labs",        status: "draft",   items: 0, total_value: 0,     created_at: "2026-03-12" },
];

// ─── Transfers ────────────────────────────────────────────────
export const mockTransfers: Transfer[] = [
  { id: "t1", reference: "TRNF-2024-0011", from_location: "WH-A / Zone 1", to_location: "WH-B / Zone 1", status: "done",    items: 2, created_at: "2026-03-13" },
  { id: "t2", reference: "TRNF-2024-0012", from_location: "WH-A / Zone 2", to_location: "WH-A / Zone 3", status: "waiting", items: 3, created_at: "2026-03-14" },
  { id: "t3", reference: "TRNF-2024-0013", from_location: "WH-B / Zone 1", to_location: "WH-C / Zone 1", status: "ready",   items: 1, created_at: "2026-03-14" },
];

// ─── Adjustments ──────────────────────────────────────────────
export const mockAdjustments: Adjustment[] = [
  { id: "a1", reference: "ADJ-2024-0009", reason: "Cycle Count Variance",   status: "done",    items: 2, created_at: "2026-03-13" },
  { id: "a2", reference: "ADJ-2024-0010", reason: "Damaged Goods Write-off", status: "waiting", items: 1, created_at: "2026-03-14" },
  { id: "a3", reference: "ADJ-2024-0008", reason: "Receiving Discrepancy",   status: "done",    items: 3, created_at: "2026-03-12" },
];

// ─── Current Stock ────────────────────────────────────────────
export const mockStock: StockEntry[] = [
  { product_id: "p1", product_sku: "SKU-0001", product_name: "Wireless Headphones Pro",  warehouse: "WH-A", location: "Zone 1", quantity: 840,  reserved: 80,  available: 760 },
  { product_id: "p1", product_sku: "SKU-0001", product_name: "Wireless Headphones Pro",  warehouse: "WH-B", location: "Zone 2", quantity: 400,  reserved: 40,  available: 360 },
  { product_id: "p2", product_sku: "SKU-0002", product_name: "Ergonomic Office Chair",   warehouse: "WH-A", location: "Zone 1", quantity: 85,   reserved: 12,  available: 73  },
  { product_id: "p3", product_sku: "SKU-0003", product_name: "USB-C Hub 7-Port",         warehouse: "WH-A", location: "Zone 2", quantity: 2100, reserved: 180, available: 1920 },
  { product_id: "p3", product_sku: "SKU-0003", product_name: "USB-C Hub 7-Port",         warehouse: "WH-B", location: "Zone 1", quantity: 1300, reserved: 100, available: 1200 },
  { product_id: "p4", product_sku: "SKU-0004", product_name: "Mechanical Keyboard TKL",  warehouse: "WH-A", location: "Zone 2", quantity: 22,   reserved: 5,   available: 17  },
  { product_id: "p5", product_sku: "SKU-0005", product_name: "Standing Desk Frame",      warehouse: "WH-B", location: "Zone 1", quantity: 140,  reserved: 18,  available: 122 },
  { product_id: "p6", product_sku: "SKU-0006", product_name: "27\" 4K Monitor",          warehouse: "WH-B", location: "Zone 3", quantity: 560,  reserved: 45,  available: 515 },
  { product_id: "p7", product_sku: "SKU-0007", product_name: "Cable Management Kit",     warehouse: "WH-B", location: "Zone 1", quantity: 8200, reserved: 0,   available: 8200 },
  { product_id: "p8", product_sku: "SKU-0008", product_name: "Webcam 1080p Auto-Focus",  warehouse: "WH-A", location: "Zone 2", quantity: 18,   reserved: 8,   available: 10  },
];

// ─── KPIs ─────────────────────────────────────────────────────
export const mockKPIs: KPI[] = [
  { label: "Total SKUs",         value: "8",       delta: +2,   trend: "up"   },
  { label: "Total Stock Units",  value: "14,087",  delta: +8.4, unit: "%",    trend: "up"   },
  { label: "Reserved Units",     value: "488",     delta: -3.2, unit: "%",    trend: "down" },
  { label: "Low Stock Alerts",   value: "3",       delta: +1,               trend: "up"   },
  { label: "Open Receipts",      value: "3",       delta: 0,                trend: "neutral" },
  { label: "Open Deliveries",    value: "2",       delta: -1,               trend: "down" },
  { label: "Pending Transfers",  value: "2",       delta: 0,                trend: "neutral" },
  { label: "Avg Fill Rate",      value: "96.5%",   delta: +1.2, unit: "%",   trend: "up"   },
];

export const lowStockProducts = mockProducts.filter(p => p.available <= p.low_stock_threshold);
