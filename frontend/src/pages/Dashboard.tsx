import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/Layout";
import { KPIGrid } from "@/components/KPIGrid";
import { LedgerTable } from "@/components/LedgerTable";
import { PageShell, Section } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Reveal } from "@/components/Reveal";
import {
  fetchDashboardKPIs, fetchLedger, fetchReceipts, fetchDeliveries, fetchLowStockProducts,
  type LedgerEntry, type Receipt, type Delivery, type Product, type DashboardKPIs,
} from "@/lib/api";
import { AlertTriangle, ArrowRight, Zap, TrendingUp, Database, Cpu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

// KPI adapter: maps backend DashboardKPIs to the shape KPIGrid expects
function buildKPIs(d: DashboardKPIs) {
  return [
    { label: "Total SKUs",        value: d.total_sku_count,      delta: 0,  trend: "neutral" as const },
    { label: "Low Stock Alerts",  value: d.low_stock_count,      delta: 0,  trend: d.low_stock_count > 0 ? "up" as const : "neutral" as const },
    { label: "Pending Documents", value: d.pending_documents,    delta: 0,  trend: "neutral" as const },
    { label: "Today Movements",   value: d.today_movements,      delta: 0,  trend: "up" as const },
  ];
}


// Animated typing text
const phrases = [
  "Inventory at the speed of light.",
  "Atomic transactions. Zero drift.",
  "Redis-cached. Always accurate.",
  "Domain-driven. Production-grade.",
];

function TypedHeadline() {
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShown(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % phrases.length);
        setShown(true);
      }, 400);
    }, 3200);
    return () => clearInterval(interval);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {shown && (
        <motion.span
          key={idx}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="block"
        >
          {phrases[idx]}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();

  // ── API state ────────────────────────────────────────────────────────────
  const [kpis, setKpis] = useState(buildKPIs({ total_sku_count: 0, low_stock_count: 0, pending_documents: 0, today_movements: 0 }));
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);

  useEffect(() => {
    fetchDashboardKPIs().then((d) => setKpis(buildKPIs(d))).catch(console.error);
    fetchLedger({ limit: "10" }).then(setLedgerEntries).catch(console.error);
    fetchReceipts().then(setReceipts).catch(console.error);
    fetchDeliveries().then(setDeliveries).catch(console.error);
    fetchLowStockProducts().then(setLowStock).catch(console.error);
  }, []);
  // ── end API state ─────────────────────────────────────────────────────────

  return (
    <Layout
      title="Dashboard"
      subtitle="Real-time inventory overview · 4 warehouses synchronized"
    >
      <PageShell>

        {/* ── Hero Banner ──────────────────────────────────────────── */}
        <Reveal>
          <div
            className="relative rounded-lg border border-primary/20 overflow-hidden"
            style={{
              background: "linear-gradient(120deg, hsl(24 100% 97%) 0%, hsl(28 100% 98%) 40%, hsl(0 0% 100%) 100%)",
            }}
          >
            {/* Mesh gradient blob */}
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, hsl(24 95% 50% / 0.15) 0%, transparent 70%)", filter: "blur(30px)" }} />
            <div className="absolute right-24 bottom-0 h-24 w-24 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, hsl(28 100% 60% / 0.12) 0%, transparent 70%)", filter: "blur(20px)" }} />

            {/* Animated grid lines */}
            <div className="absolute inset-0 pointer-events-none opacity-30"
              style={{
                backgroundImage: "linear-gradient(hsl(24 95% 50% / 0.08) 1px, transparent 1px), linear-gradient(90deg, hsl(24 95% 50% / 0.08) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />

            <div className="relative z-10 px-6 py-5 flex items-center justify-between gap-6">
              <div className="flex-1 min-w-0">
                {/* Tag */}
                <div className="flex items-center gap-2 mb-2">
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute h-full w-full rounded-full bg-primary opacity-60" />
                    <span className="relative rounded-full h-1.5 w-1.5 bg-primary" />
                  </span>
                  <span className="font-mono text-[11px] text-primary font-bold uppercase tracking-widest">
                    CoreInventory · Live
                  </span>
                </div>

                {/* Rotating headline */}
                <h2 className="text-xl font-bold tracking-tight text-foreground h-7 overflow-hidden">
                  <TypedHeadline />
                </h2>

                <p className="font-mono text-[11px] text-muted-foreground mt-1.5">
                  Stock level for SKU-9928 synchronized across 4 nodes.
                </p>
              </div>

              {/* Stats strip */}
              <div className="hidden md:flex items-center gap-4 shrink-0">
                {[
                  { icon: Database, label: "Ledger Rows", value: "10" },
                  { icon: Cpu,      label: "Cache Hits",  value: "98.4%" },
                  { icon: TrendingUp, label: "Fill Rate", value: "96.5%" },
                ].map(stat => (
                  <div key={stat.label} className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <stat.icon size={11} className="text-primary" />
                      <span className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">{stat.label}</span>
                    </div>
                    <span className="font-mono text-base font-black text-foreground tabular-nums">{stat.value}</span>
                  </div>
                ))}
              </div>

              <Zap size={32} className="hidden lg:block text-primary/30 shrink-0" />
            </div>

            {/* Orange bottom border accent */}
            <div className="absolute bottom-0 left-0 right-0 h-[2px]"
              style={{ background: "linear-gradient(90deg, transparent, hsl(24 95% 50% / 0.6), transparent)" }} />
          </div>
        </Reveal>

        {/* ── KPI Grid ─────────────────────────────────────────────── */}
        <KPIGrid kpis={kpis} />

        {/* ── Main content grid ────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* Ledger */}
          <Reveal delay={0.05} className="xl:col-span-2">
            <Section
              title="Recent Ledger Activity"
              description="Append-only audit trail · stock_ledger"
              actions={
                <button onClick={() => navigate("/ledger")}
                  className="flex items-center gap-1 text-xs text-primary hover:underline font-mono">
                  View all <ArrowRight size={11} />
                </button>
              }
            >
              <LedgerTable entries={ledgerEntries.slice(0, 6)} compact />
            </Section>
          </Reveal>

          {/* Right panel */}
          <div className="flex flex-col gap-4">

            {/* Low Stock */}
            <Reveal delay={0.1}>
              <Section title="Low Stock Alerts" description={`${lowStock.length} SKUs below threshold`}>
                <div className="divide-y divide-border">
                  {lowStock.length === 0 && (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground font-mono">
                      All stock levels nominal
                    </div>
                  )}
                  {lowStock.map((p, i) => (
                    <motion.div key={p.id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.07 }}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-primary-muted/40 transition-colors group"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle size={10} className="text-warning shrink-0" />
                          <span className="font-mono text-xs font-bold text-foreground">{p.sku}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate max-w-36">{p.name}</p>
                      </div>
                      <div className="text-right">
                        <span className={cn("font-mono text-sm font-black tabular-nums block",
                          p.available <= 0 ? "text-destructive" : "text-warning")}>
                          {p.available}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">/ {p.low_stock_threshold}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </Section>
            </Reveal>

            {/* Open Ops */}
            <Reveal delay={0.15}>
              <Section title="Open Operations" description="Pending action required">
                <div className="divide-y divide-border">
                  {receipts.filter(r => r.status !== "done" && r.status !== "canceled").slice(0, 3).map(r => (
                    <div key={r.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-primary-muted/30 transition-colors">
                      <div>
                        <p className="font-mono text-[11px] text-foreground font-semibold">{r.reference}</p>
                        <p className="text-[10px] text-muted-foreground">{r.supplier}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                  {deliveries.filter(d => d.status !== "done" && d.status !== "canceled").slice(0, 2).map(d => (
                    <div key={d.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-primary-muted/30 transition-colors">
                      <div>
                        <p className="font-mono text-[11px] text-foreground font-semibold">{d.reference}</p>
                        <p className="text-[10px] text-muted-foreground">{d.customer}</p>
                      </div>
                      <StatusBadge status={d.status} />
                    </div>
                  ))}
                </div>
              </Section>
            </Reveal>
          </div>
        </div>

        {/* ── Architecture cards ───────────────────────────────────── */}
        <Reveal delay={0.05}>
          <Section title="Backend Architecture" description="Domain-Driven Layered Architecture · Production-grade">
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { layer: "API Layer",        desc: "Express · JWT · Zod",               accent: "hsl(24 95% 50%)" },
                { layer: "Auth Module",      desc: "JWT · RBAC · OTP",                 accent: "hsl(142 71% 42%)" },
                { layer: "Inventory Module", desc: "Receipts · Deliveries",             accent: "hsl(38 92% 50%)" },
                { layer: "Stock Module",     desc: "Ledger · Reservations",             accent: "hsl(24 95% 50%)" },
                { layer: "Redis Cache",      desc: "stock:{pid}:{lid}",                 accent: "hsl(142 71% 42%)" },
                { layer: "BullMQ Jobs",      desc: "Alerts · Cleanup · Email",          accent: "hsl(0 84% 55%)" },
              ].map((item, i) => (
                <motion.div
                  key={item.layer}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ scale: 1.04, y: -2 }}
                  className="rounded-md border border-border bg-surface p-3 text-center relative overflow-hidden cursor-none"
                  style={{ boxShadow: "0 1px 3px hsl(0 0% 0% / 0.04)" }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = `${item.accent}44`;
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 4px 16px ${item.accent}22`;
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.borderColor = "";
                    (e.currentTarget as HTMLElement).style.boxShadow = "0 1px 3px hsl(0 0% 0% / 0.04)";
                  }}
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] rounded-t"
                    style={{ background: item.accent }} />
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider mb-1 mt-1"
                    style={{ color: item.accent }}>
                    {item.layer}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{item.desc}</div>
                </motion.div>
              ))}
            </div>

          </Section>
        </Reveal>
      </PageShell>
    </Layout>
  );
}
