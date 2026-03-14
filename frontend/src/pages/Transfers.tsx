import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Reveal } from "@/components/Reveal";
import { fetchTransfers, type Transfer } from "@/lib/api";
import { Plus, ArrowLeftRight, Zap } from "lucide-react";

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  useEffect(() => { fetchTransfers().then(setTransfers).catch(console.error); }, []);
  return (
    <Layout
      title="Internal Transfers"
      subtitle="Move stock between locations · Two ledger rows per transfer"
      actions={
        <TableActionButton variant="primary">
          <Plus size={13} />
          New Transfer
        </TableActionButton>
      }
    >
      <PageShell>
        {/* Banner */}
        <Reveal>
          <div
            className="rounded-md border border-primary/20 px-5 py-4 relative overflow-hidden"
            style={{ background: "linear-gradient(120deg, hsl(24 100% 97%), hsl(0 0% 100%))" }}
          >
            <div className="absolute -right-10 -top-10 h-40 w-40 pointer-events-none"
              style={{ background: "radial-gradient(circle, hsl(24 95% 50% / 0.12), transparent 70%)", filter: "blur(20px)" }} />
            <div className="flex items-start gap-3 relative z-10">
              <div className="h-8 w-8 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: "linear-gradient(135deg, hsl(24 95% 50%), hsl(28 100% 58%))", boxShadow: "0 2px 8px hsl(24 95% 50% / 0.35)" }}>
                <ArrowLeftRight size={14} className="text-white" />
              </div>
              <div>
                <p className="font-mono text-xs text-primary font-bold">Dual Ledger Write Pattern</p>
                <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                  Each transfer writes exactly <strong className="text-foreground">2 atomic ledger entries</strong>:
                  {" "}<span className="text-destructive font-semibold">TRANSFER_OUT</span> from source +{" "}
                  <span className="text-success font-semibold">TRANSFER_IN</span> to destination. Same reference, same transaction.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Table */}
        <Reveal delay={0.05}>
          <Section
            title="Internal Transfers"
            description="GET /transfers · POST /transfers · PATCH /transfers/:id/status"
          >
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border" style={{ background: "hsl(var(--surface) / 0.5)" }}>
                    {["Reference", "From", "", "To", "Status", "Items", "Created"].map((h, i) => (
                      <th key={i} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((t, i) => (
                    <motion.tr
                      key={t.id}
                      initial={{ opacity: 0, y: 5 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.06 }}
                      className="border-b border-border/60 group relative cursor-none"
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "hsl(24 95% 50% / 0.04)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ""; }}
                    >
                      <td className="relative py-2.5 px-4">
                        <div className="absolute left-0 top-0 bottom-0 w-[2px] opacity-0 group-hover:opacity-100 transition-opacity rounded-r"
                          style={{ background: "linear-gradient(180deg, hsl(24 95% 50%), hsl(28 100% 60%))" }} />
                        <span className="font-mono text-xs font-bold text-foreground">{t.reference}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground font-mono">{t.from_location}</td>
                      <td className="py-2.5 px-4 text-center">
                        <motion.div whileHover={{ scale: 1.3, rotate: 10 }} transition={{ type: "spring", stiffness: 400 }}>
                          <ArrowLeftRight size={13} className="text-primary mx-auto" />
                        </motion.div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground font-mono">{t.to_location}</td>
                      <td className="py-2.5 px-4"><StatusBadge status={t.status} /></td>
                      <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground tabular-nums">{t.items}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{t.created_at}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </Reveal>

        {/* Code block */}
        <Reveal delay={0.1}>
          <Section title="Transfer Transaction Code" description="src/services/inventory.service.ts">
            <div className="p-4">
              <div className="rounded-md border border-border overflow-hidden" style={{ background: "hsl(var(--surface))" }}>
                {/* Code header */}
                <div className="flex items-center gap-2 px-4 py-2 border-b border-border">
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                    <div className="h-2.5 w-2.5 rounded-full bg-success/60" />
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground ml-2">inventory.service.ts · validateTransfer()</span>
                  <div className="ml-auto flex items-center gap-1">
                    <Zap size={10} className="text-primary" />
                    <span className="font-mono text-[10px] text-primary">atomic</span>
                  </div>
                </div>
                <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto p-4 scrollbar-thin">
{`async validateTransfer(transferId: string) {
  return await db.transaction(async (tx) => {
    const items = await this.transferRepo.findItems(transferId, tx);
    
    for (const item of items) {
      // Write TRANSFER_OUT to source
      await this.ledgerRepo.create({
        product_id: item.product_id,
        location_id: item.from_location_id,
        quantity: -item.quantity,           // negative
        type: 'TRANSFER_OUT',
        reference: \`TRNF-\${transferId}\`
      }, tx);

      // Write TRANSFER_IN to destination
      await this.ledgerRepo.create({
        product_id: item.product_id,
        location_id: item.to_location_id,
        quantity: +item.quantity,           // positive
        type: 'TRANSFER_IN',
        reference: \`TRNF-\${transferId}\`   // same ref
      }, tx);

      // Invalidate both locations in Redis cache
      await stockCache.invalidate(item.product_id, item.from_location_id);
      await stockCache.invalidate(item.product_id, item.to_location_id);
    }

    return await this.transferRepo.updateStatus(transferId, 'done', tx);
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
