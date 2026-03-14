/**
 * CoreInventory — API service layer
 *
 * All functions call the real backend via the Vite dev proxy (/api/*).
 * Responses are normalised to match the field names already used in the
 * existing page components (same shape as the old mockData types) so that
 * the UI templates don't need to change at all.
 *
 * Backend base URL  : http://localhost:3000  (via Vite proxy /api)
 * Auth              : DEV_BYPASS_AUTH=true on the backend so no token needed in dev
 */

const BASE = "/api";

// ─── Generic fetch wrapper ─────────────────────────────────────────────────
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      // If a token was ever stored (production login flow) send it automatically
      ...(localStorage.getItem("ci_token")
        ? { Authorization: `Bearer ${localStorage.getItem("ci_token")}` }
        : {}),
    },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ════════════════════════════════════════════════════════════════════════════
// Products
// ════════════════════════════════════════════════════════════════════════════
export interface Product {
  id: string;          // mapped from product_id
  product_id: number;
  sku: string;
  name: string;
  category: string;   // mapped from category_name
  unit: string;       // mapped from abbreviation | unit_name
  price: number;      // mapped from unit_cost
  total_stock: number;    // = on_hand
  reserved: number;       // always 0 (backend doesn't expose reserves yet)
  available: number;      // = on_hand
  low_stock_threshold: number;  // = reorder_level
  low_stock: boolean;
  is_active: boolean;
}

interface RawProduct {
  product_id: number;
  sku: string;
  name: string;
  category_name?: string;
  abbreviation?: string;
  unit_name?: string;
  unit_cost: number;
  on_hand: number;
  reorder_level: number;
  low_stock: boolean;
  is_active: boolean;
}

function mapProduct(r: RawProduct): Product {
  return {
    id: String(r.product_id),
    product_id: r.product_id,
    sku: r.sku,
    name: r.name,
    category: r.category_name ?? "—",
    unit: r.abbreviation ?? r.unit_name ?? "pcs",
    price: Number(r.unit_cost),
    total_stock: Number(r.on_hand),
    reserved: 0,
    available: Number(r.on_hand),
    low_stock_threshold: Number(r.reorder_level),
    low_stock: r.low_stock,
    is_active: r.is_active,
  };
}

export async function fetchProducts(params?: Record<string, string>): Promise<Product[]> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  const res = await apiFetch<{ data: RawProduct[] }>(`/products${qs}`);
  return res.data.map(mapProduct);
}

// ════════════════════════════════════════════════════════════════════════════
// Ledger
// ════════════════════════════════════════════════════════════════════════════
export type LedgerType = "INCOMING" | "OUTGOING" | "TRANSFER_OUT" | "TRANSFER_IN" | "ADJUSTMENT";

export interface LedgerEntry {
  id: string;
  timestamp: string;
  product_sku: string;
  product_name: string;
  quantity: number;
  type: LedgerType;
  reference: string;
  location: string;
  user: string;
}

interface RawLedger {
  ledger_id: number;
  quantity_change: number;
  movement_type: string;
  reference_type: string;
  reference_id: number;
  created_at: string;
  product: { product_id: number; name: string; sku: string };
  location?: { location_name: string; warehouse_name?: string } | null;
  actor?: { name: string } | null;
}

function mapLedger(r: RawLedger): LedgerEntry {
  const locLabel = r.location
    ? `${r.location.warehouse_name ?? ""} / ${r.location.location_name}`.trim()
    : "—";
  return {
    id: String(r.ledger_id),
    timestamp: r.created_at,
    product_sku: r.product.sku,
    product_name: r.product.name,
    quantity: Number(r.quantity_change),
    type: r.movement_type as LedgerType,
    reference: r.reference_id ? `${r.reference_type}-${r.reference_id}` : r.reference_type,
    location: locLabel,
    user: r.actor?.name ?? "system",
  };
}

export async function fetchLedger(params?: Record<string, string>): Promise<LedgerEntry[]> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  const res = await apiFetch<{ data: RawLedger[] }>(`/ledger${qs}`);
  return res.data.map(mapLedger);
}

// ════════════════════════════════════════════════════════════════════════════
// Receipts
// ════════════════════════════════════════════════════════════════════════════
export type Status = "draft" | "waiting" | "ready" | "done" | "canceled";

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

interface RawReceipt {
  receipt_id: number;
  reference: string;
  supplier_name?: string;
  status: Status;
  item_count?: number;
  total_value?: number;
  created_at: string;
  updated_at: string;
}

function mapReceipt(r: RawReceipt): Receipt {
  return {
    id: String(r.receipt_id),
    reference: r.reference,
    supplier: r.supplier_name ?? "—",
    status: r.status,
    items: r.item_count ?? 0,
    total_value: Number(r.total_value ?? 0),
    created_at: r.created_at?.slice(0, 10) ?? "",
    updated_at: r.updated_at?.slice(0, 10) ?? "",
  };
}

export async function fetchReceipts(): Promise<Receipt[]> {
  const res = await apiFetch<{ data: RawReceipt[] }>("/receipts");
  return res.data.map(mapReceipt);
}

// ════════════════════════════════════════════════════════════════════════════
// Deliveries
// ════════════════════════════════════════════════════════════════════════════
export interface Delivery {
  id: string;
  reference: string;
  customer: string;
  status: Status;
  items: number;
  total_value: number;
  created_at: string;
}

interface RawDelivery {
  delivery_id: number;
  reference: string;
  customer_name?: string;
  status: Status;
  item_count?: number;
  total_value?: number;
  created_at: string;
}

function mapDelivery(r: RawDelivery): Delivery {
  return {
    id: String(r.delivery_id),
    reference: r.reference,
    customer: r.customer_name ?? "—",
    status: r.status,
    items: r.item_count ?? 0,
    total_value: Number(r.total_value ?? 0),
    created_at: r.created_at?.slice(0, 10) ?? "",
  };
}

export async function fetchDeliveries(): Promise<Delivery[]> {
  const res = await apiFetch<{ data: RawDelivery[] }>("/deliveries");
  return res.data.map(mapDelivery);
}

// ════════════════════════════════════════════════════════════════════════════
// Transfers
// ════════════════════════════════════════════════════════════════════════════
export interface Transfer {
  id: string;
  reference: string;
  from_location: string;
  to_location: string;
  status: Status;
  items: number;
  created_at: string;
}

interface RawTransfer {
  transfer_id: number;
  reference: string;
  from_location_name?: string;
  to_location_name?: string;
  status: Status;
  item_count?: number;
  created_at: string;
}

function mapTransfer(r: RawTransfer): Transfer {
  return {
    id: String(r.transfer_id),
    reference: r.reference,
    from_location: r.from_location_name ?? "—",
    to_location: r.to_location_name ?? "—",
    status: r.status,
    items: r.item_count ?? 0,
    created_at: r.created_at?.slice(0, 10) ?? "",
  };
}

export async function fetchTransfers(): Promise<Transfer[]> {
  const res = await apiFetch<{ data: RawTransfer[] }>("/transfers");
  return res.data.map(mapTransfer);
}

// ════════════════════════════════════════════════════════════════════════════
// Adjustments
// ════════════════════════════════════════════════════════════════════════════
export interface Adjustment {
  id: string;
  reference: string;
  reason: string;
  status: Status;
  items: number;
  created_at: string;
}

interface RawAdjustment {
  adjustment_id: number;
  reference: string;
  reason: string;
  status: Status;
  item_count?: number;
  created_at: string;
}

function mapAdjustment(r: RawAdjustment): Adjustment {
  return {
    id: String(r.adjustment_id),
    reference: r.reference,
    reason: r.reason ?? "—",
    status: r.status,
    items: r.item_count ?? 0,
    created_at: r.created_at?.slice(0, 10) ?? "",
  };
}

export async function fetchAdjustments(): Promise<Adjustment[]> {
  const res = await apiFetch<{ data: RawAdjustment[] }>("/adjustments");
  return res.data.map(mapAdjustment);
}

// ════════════════════════════════════════════════════════════════════════════
// Warehouses
// ════════════════════════════════════════════════════════════════════════════
export interface Warehouse {
  id: string;
  warehouse_id: number;
  warehouse_name: string;
  address?: string;
  is_active: boolean;
}

interface RawWarehouse {
  warehouse_id: number;
  warehouse_name: string;
  address?: string;
  is_active: boolean;
}

export async function fetchWarehouses(): Promise<Warehouse[]> {
  const res = await apiFetch<{ data: RawWarehouse[] }>("/warehouses");
  return res.data.map((r) => ({
    id: String(r.warehouse_id),
    warehouse_id: r.warehouse_id,
    warehouse_name: r.warehouse_name,
    address: r.address,
    is_active: r.is_active,
  }));
}

// ════════════════════════════════════════════════════════════════════════════
// Dashboard KPIs
// ════════════════════════════════════════════════════════════════════════════
export interface DashboardKPIs {
  total_sku_count: number;
  low_stock_count: number;
  pending_documents: number;
  today_movements: number;
}

export async function fetchDashboardKPIs(): Promise<DashboardKPIs> {
  return apiFetch<DashboardKPIs>("/dashboard/kpis");
}

export async function fetchLowStockProducts(): Promise<Product[]> {
  const res = await apiFetch<{ data: RawProduct[] }>("/dashboard/low-stock");
  return res.data.map(mapProduct);
}
