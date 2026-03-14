import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section } from "@/components/PageShell";
import { LedgerTable } from "@/components/LedgerTable";
import { Reveal } from "@/components/Reveal";
import { fetchLedger, type LedgerEntry } from "@/lib/api";
import { Search } from "lucide-react";

const types = ["ALL", "INCOMING", "OUTGOING", "TRANSFER_IN", "TRANSFER_OUT", "ADJUSTMENT"] as const;

export default function LedgerPage() {
  const [allEntries, setAllEntries] = useState<LedgerEntry[]>([]);
  useEffect(() => { fetchLedger({ limit: "200" }).then(setAllEntries).catch(console.error); }, []);
  const [filter, setFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const entries = allEntries.filter(e => {
    const typeMatch = filter === "ALL" || e.type === filter;
    const textMatch =
      e.product_sku.toLowerCase().includes(query.toLowerCase()) ||
      e.reference.toLowerCase().includes(query.toLowerCase()) ||
      e.product_name.toLowerCase().includes(query.toLowerCase());
    return typeMatch && textMatch;
  });

  return (
    <Layout
      title="Stock Ledger"
      subtitle="Append-only · Immutable source of truth · stock_ledger table"
    >
      <PageShell>
        {/* Info banner */}
        <Reveal>
          <div className="rounded border border-primary/25 px-4 py-3 flex items-start gap-3"
            style={{ background: "linear-gradient(120deg, hsl(24 100% 97%), hsl(0 0% 100%))" }}
          >
            <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 animate-pulse shrink-0" />
            <div>
              <p className="font-mono text-xs text-primary font-semibold">
                ⚡ Atomic Transaction Pattern
              </p>
              <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                Ledger entries are written only when inventory operations transition to{" "}
                <strong className="text-success">status = done</strong>.
                No UPDATE or DELETE — reversals create delta entries with negative quantities.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <Section
            title="Ledger Entries"
            description={`${allEntries.length} total entries · GET /ledger`}
            actions={
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Filter by SKU or reference…"
                  className="h-7 w-52 rounded border border-border bg-background pl-8 pr-3 text-xs outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                />
              </div>
            }
          >
            {/* Type filter */}
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border overflow-x-auto scrollbar-thin bg-surface/50">
              {types.map(t => (
                <motion.button
                  key={t}
                  onClick={() => setFilter(t)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className={`shrink-0 rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors`}
                  style={filter === t ? {
                    background: "linear-gradient(135deg, hsl(24 95% 50%), hsl(28 100% 58%))",
                    color: "white",
                    boxShadow: "0 2px 8px hsl(24 95% 50% / 0.3)"
                  } : {}}
                  {...(filter !== t ? { className: "shrink-0 rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors bg-muted text-muted-foreground hover:bg-primary-muted hover:text-primary" } : {})}
                >
                  {t.replace("_", " ")}
                </motion.button>
              ))}
              <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">
                {entries.length} entries
              </span>
            </div>

            <LedgerTable entries={entries} />
          </Section>
        </Reveal>

        {/* Schema reference */}
        <Reveal delay={0.1}>
          <Section title="stock_ledger Schema" description="PostgreSQL table definition">
            <div className="p-4">
              <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto bg-surface rounded p-3 border border-border scrollbar-thin">
{`CREATE TABLE stock_ledger (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID NOT NULL REFERENCES products(id),
  location_id  UUID NOT NULL REFERENCES locations(id),
  quantity     INTEGER NOT NULL,   -- positive=in, negative=out
  type         TEXT NOT NULL,      -- INCOMING | OUTGOING | TRANSFER_IN | TRANSFER_OUT | ADJUSTMENT
  reference    TEXT NOT NULL,      -- RECP-xxx | DELV-xxx | TRNF-xxx | ADJ-xxx
  user_id      UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ DEFAULT NOW()
  -- NO UPDATE, NO DELETE — append-only
);`}
              </pre>
            </div>
          </Section>
        </Reveal>
      </PageShell>
    </Layout>
  );
}
