import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { Plus, MapPin } from "lucide-react";

const warehouses = [
  {
    id: "wh-a", code: "WH-A", name: "Main Warehouse", city: "New York", active: true,
    locations: [
      { code: "Zone 1", type: "Storage",   capacity: 5000, used: 3200 },
      { code: "Zone 2", type: "Pick Zone",  capacity: 2000, used: 1800 },
      { code: "Zone 3", type: "Receiving",  capacity: 1000, used: 450  },
    ]
  },
  {
    id: "wh-b", code: "WH-B", name: "East Distribution Center", city: "Boston", active: true,
    locations: [
      { code: "Zone 1", type: "Storage",   capacity: 8000, used: 4900 },
      { code: "Zone 2", type: "Pick Zone",  capacity: 3000, used: 2100 },
      { code: "Zone 3", type: "Bulk",       capacity: 6000, used: 3800 },
    ]
  },
  {
    id: "wh-c", code: "WH-C", name: "West Fulfillment", city: "Los Angeles", active: true,
    locations: [
      { code: "Zone 1", type: "Storage",   capacity: 4000, used: 1200 },
    ]
  },
];

export default function WarehousesPage() {
  return (
    <Layout
      title="Warehouses & Locations"
      subtitle="Infrastructure layer · warehouses + locations tables"
      actions={
        <div className="flex gap-2">
          <TableActionButton variant="default">
            <Plus size={13} />
            New Location
          </TableActionButton>
          <TableActionButton variant="primary">
            <Plus size={13} />
            New Warehouse
          </TableActionButton>
        </div>
      }
    >
      <PageShell>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {warehouses.map((wh, i) => {
            const totalCap = wh.locations.reduce((a, l) => a + l.capacity, 0);
            const totalUsed = wh.locations.reduce((a, l) => a + l.used, 0);
            const fillPct = Math.round((totalUsed / totalCap) * 100);

            return (
              <motion.div
                key={wh.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-md border border-border bg-card overflow-hidden"
              >
                {/* Header */}
                <div className="px-4 py-3 border-b border-border flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black text-primary bg-primary-muted border border-primary/20 px-2 py-0.5 rounded">
                        {wh.code}
                      </span>
                      <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-soft" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mt-1">{wh.name}</p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin size={10} />
                      {wh.city}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xl font-bold text-foreground tabular-nums">{fillPct}%</div>
                    <div className="font-mono text-[10px] text-muted-foreground">utilization</div>
                  </div>
                </div>

                {/* Capacity bar */}
                <div className="px-4 pt-3 pb-1">
                  <div className="flex justify-between font-mono text-[10px] text-muted-foreground mb-1">
                    <span>{totalUsed.toLocaleString()} used</span>
                    <span>{totalCap.toLocaleString()} capacity</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                {/* Locations */}
                <div className="divide-y divide-border mt-2">
                  {wh.locations.map(loc => {
                    const locPct = Math.round((loc.used / loc.capacity) * 100);
                    return (
                      <div key={loc.code} className="px-4 py-2.5 flex items-center justify-between hover:bg-muted/40 transition-colors">
                        <div>
                          <p className="text-xs font-medium text-foreground">{wh.code} / {loc.code}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{loc.type}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-mono text-xs font-semibold text-foreground tabular-nums">{loc.used.toLocaleString()}</p>
                            <p className="font-mono text-[10px] text-muted-foreground">/ {loc.capacity.toLocaleString()}</p>
                          </div>
                          <div className="w-12 h-1 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-success"
                              style={{ width: `${locPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Schema */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Section title="warehouses Table" description="PostgreSQL schema">
            <div className="p-4">
              <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed bg-surface rounded p-3 border border-border">
{`CREATE TABLE warehouses (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code       TEXT UNIQUE NOT NULL,   -- WH-A
  name       TEXT NOT NULL,
  address    JSONB,
  active     BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`}
              </pre>
            </div>
          </Section>
          <Section title="locations Table" description="PostgreSQL schema">
            <div className="p-4">
              <pre className="font-mono text-[11px] text-muted-foreground leading-relaxed bg-surface rounded p-3 border border-border">
{`CREATE TABLE locations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  code         TEXT NOT NULL,        -- Zone 1
  type         TEXT,                 -- storage | pick | bulk
  capacity     INTEGER,
  active       BOOLEAN DEFAULT true,
  UNIQUE (warehouse_id, code)
);`}
              </pre>
            </div>
          </Section>
        </div>
      </PageShell>
    </Layout>
  );
}
