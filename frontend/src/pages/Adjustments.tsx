import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { fetchAdjustments, type Adjustment } from "@/lib/api";
import { Plus } from "lucide-react";

export default function AdjustmentsPage() {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  useEffect(() => { fetchAdjustments().then(setAdjustments).catch(console.error); }, []);
  return (
    <Layout
      title="Stock Adjustments"
      subtitle="Variance corrections · ADJ-xxxx · Delta entries"
      actions={
        <TableActionButton variant="primary">
          <Plus size={13} />
          New Adjustment
        </TableActionButton>
      }
    >
      <PageShell>
        <div className="rounded border border-border bg-surface px-4 py-3">
          <p className="font-mono text-[11px] text-foreground font-semibold">Adjustment Logic</p>
          <p className="font-mono text-[10px] text-muted-foreground mt-1">
            Adjustments compare <code>counted_quantity</code> vs <code>system_quantity</code>.
            The difference is written as a delta entry (positive or negative) to the stock_ledger.
            No stock records are ever overwritten or deleted.
          </p>
        </div>

        <Section
          title="All Adjustments"
          description="GET /adjustments · POST /adjustments · PATCH /adjustments/:id/status"
        >
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-border">
                  {["Reference", "Reason", "Status", "Items", "Created"].map(h => (
                    <th key={h} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {adjustments.map((a, i) => (
                  <motion.tr
                    key={a.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="border-b border-border/60 hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-bold text-foreground">{a.reference}</td>
                    <td className="py-2.5 px-4 text-xs text-foreground">{a.reason}</td>
                    <td className="py-2.5 px-4"><StatusBadge status={a.status} /></td>
                    <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground tabular-nums">{a.items}</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{a.created_at}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Adjustment Service" description="src/modules/adjustments/adjustments.service.ts">
          <div className="p-4">
            <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto bg-surface rounded p-3 border border-border">
{`async validateAdjustment(adjustmentId: string) {
  return await db.transaction(async (tx) => {
    const items = await this.adjRepo.findItems(adjustmentId, tx);
    
    for (const item of items) {
      // Compute delta from ledger (or Redis cache)
      const systemQty = await stockCache.get(
        item.product_id, item.location_id
      );
      const delta = item.counted_quantity - systemQty;
      
      if (delta === 0) continue; // No change needed

      // Write ADJUSTMENT ledger entry
      await this.ledgerRepo.create({
        product_id: item.product_id,
        location_id: item.location_id,
        quantity: delta,              // +/- difference
        type: 'ADJUSTMENT',
        reference: \`ADJ-\${adjustmentId}\`
      }, tx);

      // Increment Redis counter
      await stockCache.increment(
        item.product_id, item.location_id, delta
      );
    }

    return await this.adjRepo.updateStatus(adjustmentId, 'done', tx);
  });
}`}
            </pre>
          </div>
        </Section>
      </PageShell>
    </Layout>
  );
}
