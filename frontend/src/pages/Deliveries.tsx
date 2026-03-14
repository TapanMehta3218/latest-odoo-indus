import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { fetchDeliveries, type Delivery } from "@/lib/api";
import { Plus } from "lucide-react";

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  useEffect(() => { fetchDeliveries().then(setDeliveries).catch(console.error); }, []);
  return (
    <Layout
      title="Deliveries"
      subtitle="Outgoing inventory · deliveries table · DELV-xxxx"
      actions={
        <TableActionButton variant="primary">
          <Plus size={13} />
          New Delivery
        </TableActionButton>
      }
    >
      <PageShell>
        <div className="rounded border border-warning/30 bg-warning/8 px-4 py-3">
          <p className="font-mono text-[11px] text-warning font-semibold">Reservation Pattern</p>
          <p className="font-mono text-[10px] text-muted-foreground mt-1">
            When a delivery is created, stock is <strong>reserved</strong> immediately via <code>ReservationService</code>.
            Stock is only deducted from the ledger when status → <span className="text-success font-semibold">done</span>.
            Reservations are released on <span className="text-destructive font-semibold">canceled</span>.
          </p>
        </div>

        <Section
          title="All Deliveries"
          description="GET /deliveries · POST /deliveries · PATCH /deliveries/:id/status"
        >
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-border">
                  {["Reference", "Customer", "Status", "Items", "Total Value", "Created"].map(h => (
                    <th key={h} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d, i) => (
                  <motion.tr
                    key={d.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-border/60 hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-bold text-foreground">{d.reference}</td>
                    <td className="py-2.5 px-4 text-xs text-foreground">{d.customer}</td>
                    <td className="py-2.5 px-4"><StatusBadge status={d.status} /></td>
                    <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground tabular-nums">{d.items}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-foreground tabular-nums">
                      {d.total_value > 0 ? `$${d.total_value.toLocaleString()}` : "—"}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{d.created_at}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Section title="Reservation Service" description="src/services/reservation.service.ts">
            <div className="p-4">
              <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto bg-surface rounded p-3 border border-border">
{`async reserveStock(deliveryId, items) {
  for (const item of items) {
    const available = await stockCache
      .get(item.product_id, item.location_id);
    
    if (available < item.quantity)
      throw new Error(
        \`Insufficient committed stock 
         in \${item.location}\`
      );

    await reservationRepo.create({
      product_id: item.product_id,
      quantity: item.quantity,
      reference: \`DELV-\${deliveryId}\`,
      expires_at: addHours(new Date(), 48)
    });
  }
}`}
              </pre>
            </div>
          </Section>

          <Section title="BullMQ: Reservation Cleanup" description="src/jobs/workers/reservation.worker.ts">
            <div className="p-4">
              <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed overflow-x-auto bg-surface rounded p-3 border border-border">
{`// Runs every 5 minutes
const reservationWorker = new Worker(
  'reservations',
  async job => {
    await reservationService
      .releaseExpired();
    
    logger.info(
      \`Released expired reservations\`
    );
  },
  { connection: redisConnection }
);

// Schedule
new QueueScheduler('reservations');
reservationQueue.add(
  'cleanup',
  {},
  { repeat: { every: 5 * 60 * 1000 } }
);`}
              </pre>
            </div>
          </Section>
        </div>
      </PageShell>
    </Layout>
  );
}
