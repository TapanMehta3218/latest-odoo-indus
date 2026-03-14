import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { Reveal } from "@/components/Reveal";
import { fetchProducts } from "@/lib/api";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

// Shape the existing JSX expects
interface StockEntry {
  product_id: string;
  product_sku: string;
  product_name: string;
  warehouse: string;
  location: string;
  quantity: number;
  reserved: number;
  available: number;
}

export default function StockPage() {
  const [stockData, setStockData] = useState<StockEntry[]>([]);
  useEffect(() => {
    fetchProducts({ limit: "200" }).then((products) => {
      // Map products to a flat stock-entry list (one row per product per warehouse location)
      // Until the backend exposes a dedicated /stock endpoint the product on_hand is used
      const entries: StockEntry[] = products.map((p) => ({
        product_id: p.id,
        product_sku: p.sku,
        product_name: p.name,
        warehouse: "WH",
        location: "—",
        quantity: p.total_stock,
        reserved: p.reserved,
        available: p.available,
      }));
      setStockData(entries);
    }).catch(console.error);
  }, []);

  const [view, setView] = useState<"table" | "grid">("table");

  const grouped = stockData.reduce<Record<string, StockEntry[]>>((acc, s) => {
    if (!acc[s.product_sku]) acc[s.product_sku] = [];
    acc[s.product_sku].push(s);
    return acc;
  }, {});

  return (
    <Layout
      title="Current Stock"
      subtitle="current_stock view · Computed from stock_ledger via Redis cache"
      actions={
        <div className="flex gap-2">
          <TableActionButton variant={view === "table" ? "primary" : "default"} onClick={() => setView("table")}>
            Table
          </TableActionButton>
          <TableActionButton variant={view === "grid" ? "primary" : "default"} onClick={() => setView("grid")}>
            Grid
          </TableActionButton>
        </div>
      }
    >
      <PageShell>
        {/* Redis cache note */}
        <Reveal>
          <div className="rounded border border-primary/25 px-4 py-2.5 flex items-start gap-2"
            style={{ background: "linear-gradient(120deg, hsl(24 100% 97%), hsl(0 0% 100%))" }}
          >
            <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 animate-pulse shrink-0" />
            <div>
              <p className="font-mono text-[11px] text-primary font-semibold">Redis Stock Cache Active</p>
              <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                Key format: <code className="text-primary">stock:{"{product_id}:{location_id}"}</code> · Invalidated on every ledger write
              </p>
            </div>
          </div>
        </Reveal>

        {view === "table" ? (
          <Reveal delay={0.05}>
            <Section
              title="Stock by Location"
              description="GET /stock · GET /stock/product/:id · GET /stock/location/:id"
            >
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface/50">
                      {["SKU", "Product", "Warehouse", "Location", "Quantity", "Reserved", "Available", "Fill %"].map(h => (
                        <th key={h} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {stockData.map((s, i) => {
                      const fillPct = Math.round((s.available / s.quantity) * 100);
                      return (
                        <motion.tr
                          key={`${s.product_id}-${s.location}`}
                          initial={{ opacity: 0, y: 4 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.03 }}
                          whileHover={{ backgroundColor: "hsl(24 95% 50% / 0.04)" }}
                          className="border-b border-border/60 transition-colors cursor-none"
                        >
                          <td className="py-2.5 px-4 font-mono text-xs font-bold text-primary">{s.product_sku}</td>
                          <td className="py-2.5 px-4 text-xs text-foreground max-w-40 truncate">{s.product_name}</td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{s.warehouse}</td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{s.location}</td>
                          <td className="py-2.5 px-4 font-mono text-xs font-semibold text-foreground tabular-nums">
                            {s.quantity.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-destructive tabular-nums">
                            {s.reserved.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs font-bold text-success tabular-nums">
                            {s.available.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  whileInView={{ width: `${fillPct}%` }}
                                  viewport={{ once: true }}
                                  transition={{ duration: 0.7, delay: i * 0.03, ease: "easeOut" }}
                                  className={cn("h-full rounded-full", fillPct > 50 ? "bg-success" : "bg-warning")}
                                  style={fillPct > 50 ? {} : { background: "linear-gradient(90deg, hsl(24 95% 50%), hsl(38 92% 50%))" }}
                                />
                              </div>
                              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{fillPct}%</span>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Section>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {Object.entries(grouped).map(([sku, entries], i) => {
              const totalAvailable = entries.reduce((a, e) => a + e.available, 0);
              const totalQty = entries.reduce((a, e) => a + e.quantity, 0);
              const totalReserved = entries.reduce((a, e) => a + e.reserved, 0);
              return (
                <motion.div
                  key={sku}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -3, boxShadow: "0 8px 24px hsl(24 95% 50% / 0.12)", borderColor: "hsl(24 95% 50% / 0.35)" }}
                  className="rounded-md border border-border bg-card p-4 transition-all cursor-none shimmer-hover"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="font-mono text-xs font-black text-primary">{sku}</span>
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{entries[0].product_name}</p>
                    </div>
                    <Layers size={14} className="text-primary/60 shrink-0 mt-0.5" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {[
                      { label: "Total", value: totalQty },
                      { label: "Reserved", value: totalReserved },
                      { label: "Available", value: totalAvailable },
                    ].map(stat => (
                      <div key={stat.label} className="rounded bg-surface border border-border p-2 text-center">
                        <div className="font-mono text-sm font-bold text-foreground tabular-nums">{stat.value.toLocaleString()}</div>
                        <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {entries.map(e => (
                      <div key={e.location} className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-muted-foreground">{e.warehouse} · {e.location}</span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">{e.available.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </PageShell>
    </Layout>
  );
}
