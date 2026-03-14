import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { LedgerEntry } from "@/lib/mockData";

const typeConfig: Record<LedgerEntry["type"], { label: string; bg: string; text: string; border: string }> = {
  INCOMING:     { label: "IN",       bg: "hsl(142 76% 95%)", text: "hsl(142 71% 35%)", border: "hsl(142 71% 35% / 0.25)" },
  OUTGOING:     { label: "OUT",      bg: "hsl(0 86% 97%)",   text: "hsl(0 84% 50%)",   border: "hsl(0 84% 50% / 0.25)" },
  TRANSFER_IN:  { label: "TFR IN",   bg: "hsl(24 100% 96%)", text: "hsl(24 95% 44%)",  border: "hsl(24 95% 50% / 0.25)" },
  TRANSFER_OUT: { label: "TFR OUT",  bg: "hsl(38 96% 94%)",  text: "hsl(38 92% 40%)",  border: "hsl(38 92% 50% / 0.25)" },
  ADJUSTMENT:   { label: "ADJ",      bg: "hsl(0 0% 95%)",    text: "hsl(240 4% 42%)",  border: "hsl(240 4% 42% / 0.2)" },
};

interface LedgerTableProps {
  entries: LedgerEntry[];
  compact?: boolean;
}

export function LedgerTable({ entries, compact = false }: LedgerTableProps) {
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-border"
            style={{ background: "hsl(var(--surface) / 0.6)" }}>
            <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Timestamp</th>
            <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">SKU</th>
            {!compact && <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Product</th>}
            <th className="py-2 px-4 text-right font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Qty</th>
            <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Type</th>
            {!compact && <>
              <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Reference</th>
              <th className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">Location</th>
            </>}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => {
            const cfg = typeConfig[entry.type];
            const isPositive = entry.quantity > 0;

            return (
              <motion.tr
                key={entry.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03, duration: 0.25, ease: "easeOut" }}
                className="border-b border-border/50 relative group"
                style={{ transition: "background 0.12s ease" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLTableRowElement).style.background = "hsl(24 95% 50% / 0.04)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLTableRowElement).style.background = "";
                }}
              >
                {/* Left accent on hover */}
                <td className="relative py-2.5 px-4">
                  <div className="absolute left-0 top-0 bottom-0 w-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-r"
                    style={{ background: "linear-gradient(180deg, hsl(24 95% 50%), hsl(28 100% 60%))" }} />
                  <span className="font-mono text-[11px] text-muted-foreground whitespace-nowrap">{entry.timestamp}</span>
                </td>

                <td className="py-2.5 px-4">
                  <span className="font-mono text-xs font-bold text-primary">{entry.product_sku}</span>
                </td>

                {!compact && (
                  <td className="py-2.5 px-4 max-w-44 truncate text-xs text-foreground">{entry.product_name}</td>
                )}

                <td className="py-2.5 px-4 text-right">
                  <span className={cn(
                    "font-mono text-xs font-bold tabular-nums",
                    isPositive ? "text-success" : "text-destructive"
                  )}>
                    {isPositive ? "+" : ""}{entry.quantity.toLocaleString()}
                  </span>
                </td>

                <td className="py-2.5 px-4">
                  <span
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border"
                    style={{ background: cfg.bg, color: cfg.text, borderColor: cfg.border }}
                  >
                    {cfg.label}
                  </span>
                </td>

                {!compact && <>
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-[11px] text-muted-foreground hover:text-primary transition-colors whitespace-nowrap">
                      {entry.reference}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-muted-foreground whitespace-nowrap">{entry.location}</td>
                </>}
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
