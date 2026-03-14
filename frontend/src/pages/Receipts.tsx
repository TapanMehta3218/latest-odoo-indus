import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Reveal } from "@/components/Reveal";
import { fetchReceipts, type Receipt } from "@/lib/api";
import { Plus, ArrowDownToLine, Zap } from "lucide-react";

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  useEffect(() => { fetchReceipts().then(setReceipts).catch(console.error); }, []);
  return (
    <Layout
      title="Receipts"
      subtitle="Incoming inventory · receipts table · RECP-xxxx"
      actions={
        <TableActionButton variant="primary">
          <Plus size={13} />
          New Receipt
        </TableActionButton>
      }
    >
      <PageShell>
        <Reveal>
          <div className="rounded-md border border-primary/20 px-5 py-4 relative overflow-hidden"
            style={{ background: "linear-gradient(120deg, hsl(24 100% 97%), hsl(0 0% 100%))" }}>
            <div className="absolute -right-10 -top-10 h-40 w-40 pointer-events-none"
              style={{ background: "radial-gradient(circle, hsl(24 95% 50% / 0.12), transparent 70%)", filter: "blur(20px)" }} />
            <div className="flex items-start gap-3 relative z-10">
              <div className="h-8 w-8 rounded-md flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, hsl(24 95% 50%), hsl(28 100% 58%))", boxShadow: "0 2px 8px hsl(24 95% 50% / 0.35)" }}>
                <ArrowDownToLine size={14} className="text-white" />
              </div>
              <div>
                <p className="font-mono text-xs text-primary font-bold">Receipt Status Workflow</p>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  {(["draft", "waiting", "ready", "done"] as const).map((s, i) => (
                    <span key={s} className="flex items-center gap-1.5">
                      <StatusBadge status={s} />
                      {i < 3 && <span className="text-muted-foreground font-mono text-[10px]">→</span>}
                    </span>
                  ))}
                  <span className="text-muted-foreground font-mono text-[10px]">or</span>
                  <StatusBadge status="canceled" />
                </div>
                <p className="font-mono text-[10px] text-muted-foreground mt-1.5">
                  Ledger written when <span className="text-success font-semibold">status → done</span> via <code>PATCH /receipts/:id/status</code>
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <Section title="All Receipts" description="GET /receipts · POST /receipts · PATCH /receipts/:id/status">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border" style={{ background: "hsl(var(--surface) / 0.5)" }}>
                    {["Reference", "Supplier", "Status", "Items", "Total Value", "Created", "Updated"].map(h => (
                      <th key={h} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r, i) => (
                    <motion.tr key={r.id}
                      initial={{ opacity: 0, y: 4 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.05 }}
                      className="border-b border-border/60 group relative cursor-none"
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "hsl(24 95% 50% / 0.04)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ""; }}
                    >
                      <td className="relative py-2.5 px-4">
                        <div className="absolute left-0 top-0 bottom-0 w-[2px] opacity-0 group-hover:opacity-100 transition-opacity rounded-r"
                          style={{ background: "linear-gradient(180deg, hsl(24 95% 50%), hsl(28 100% 60%))" }} />
                        <span className="font-mono text-xs font-bold text-foreground">{r.reference}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-foreground">{r.supplier}</td>
                      <td className="py-2.5 px-4"><StatusBadge status={r.status} /></td>
                      <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground tabular-nums">{r.items}</td>
                      <td className="py-2.5 px-4 font-mono text-xs text-foreground tabular-nums font-semibold">
                        {r.total_value > 0 ? `$${r.total_value.toLocaleString()}` : "—"}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{r.created_at}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{r.updated_at}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </Reveal>

        <Reveal delay={0.1}>
          <Section title="validateReceipt() — Atomic Transaction" description="src/services/inventory.service.ts">
            <div className="p-4">
              <div className="rounded-md border border-border overflow-hidden" style={{ background: "hsl(var(--surface))" }}>
                <div className="flex items-center gap-2 px-4 py-2 border-b border-border">
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-success/60" />
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground ml-2">inventory.service.ts</span>
                  <div className="ml-auto flex items-center gap-1">
                    <Zap size={10} className="text-primary" />
                    <span className="font-mono text-[10px] text-primary">atomic</span>
                  </div>
                </div>
                <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto p-4 scrollbar-thin">
{`async validateReceipt(receiptId: string, userId: string) {
  return await db.transaction(async (tx) => {
    const receipt = await this.receiptRepo.findById(receiptId, tx);
    if (receipt.status === 'done') throw new Error("Already processed");

    const items = await this.receiptRepo.findItems(receiptId, tx);
    
    for (const item of items) {
      // 1. Append to Ledger (Source of Truth)
      await this.ledgerRepo.create({
        product_id: item.product_id,
        location_id: item.location_id,
        quantity: item.quantity,
        type: 'INCOMING',
        reference: \`RECP-\${receiptId}\`
      }, tx);

      // 2. Invalidate/Update Redis Cache
      await stockCache.invalidate(item.product_id, item.location_id);
    }

    return await this.receiptRepo.updateStatus(receiptId, 'done', tx);
  });
}`}
                </pre>
              </div>
            </div>
          </Section>
        </Reveal>
      </PageShell>
    </Layout>
  );
}
