import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { PageShell, Section, TableActionButton } from "@/components/PageShell";
import { Reveal } from "@/components/Reveal";
import { fetchProducts, type Product } from "@/lib/api";
import { Search, Plus, AlertTriangle, Image } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => { fetchProducts().then(setProducts).catch(console.error); }, []);
  const [query, setQuery] = useState("");

  const filtered = products.filter(
    p =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <Layout
      title="Products"
      subtitle={`${products.length} SKUs registered · products table`}
      actions={
        <TableActionButton variant="primary">
          <Plus size={13} />
          New Product
        </TableActionButton>
      }
    >
      <PageShell>
        <Reveal>
          <Section
            title="Product Catalog"
            description="POST /products · GET /products · GET /products/search?sku="
            actions={
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search SKU or name…"
                  className="h-7 w-56 rounded border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
                />
              </div>
            }
          >
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface/50">
                    {["SKU", "Name", "Category", "Unit", "Price", "Total Stock", "Reserved", "Available", "Status"].map(h => (
                      <th key={h} className="py-2 px-4 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p, i) => {
                    const isLow = p.available <= p.low_stock_threshold;
                    return (
                      <motion.tr
                        key={p.id}
                        initial={{ opacity: 0, y: 4 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.03 }}
                        whileHover={{ backgroundColor: "hsl(24 95% 50% / 0.04)" }}
                        className="border-b border-border/60 transition-colors cursor-none"
                      >
                        <td className="py-2.5 px-4">
                          <span className="font-mono text-xs font-bold text-primary">{p.sku}</span>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded bg-primary-muted flex items-center justify-center shrink-0 border border-primary/15">
                              <Image size={12} className="text-primary" />
                            </div>
                            <span className="text-xs font-medium text-foreground">{p.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="rounded border border-primary/20 bg-primary-muted px-2 py-0.5 text-[10px] font-mono text-primary">
                            {p.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">{p.unit}</td>
                        <td className="py-2.5 px-4 font-mono text-xs text-foreground tabular-nums">
                          ${p.price.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-foreground tabular-nums">
                          {p.total_stock.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground tabular-nums">
                          {p.reserved.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className={cn(
                            "font-mono text-xs font-bold tabular-nums",
                            isLow ? "text-warning" : "text-foreground"
                          )}>
                            {p.available.toLocaleString()}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          {isLow ? (
                            <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-warning">
                              <AlertTriangle size={10} />
                              LOW STOCK
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono font-bold text-success">NOMINAL</span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-4 py-2 flex items-center justify-between bg-surface/50">
              <span className="font-mono text-[10px] text-muted-foreground">
                {filtered.length} of {products.length} products
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                GET /products · POST /products · POST /products/:id/image
              </span>
            </div>
          </Section>
        </Reveal>

        {/* API Reference */}
        <Reveal delay={0.05}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { method: "GET",   path: "/products",           desc: "List all products with stock" },
              { method: "POST",  path: "/products",           desc: "Create product with Zod validation" },
              { method: "PATCH", path: "/products/:id",       desc: "Update product metadata" },
              { method: "POST",  path: "/products/:id/image", desc: "Upload via Cloudinary · multer" },
              { method: "GET",   path: "/products/:id",       desc: "Single product with ledger" },
              { method: "GET",   path: "/products/search",    desc: "Search by SKU query param" },
            ].map((ep, i) => (
              <motion.div
                key={ep.path + ep.method}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ scale: 1.02 }}
                className="rounded border border-border bg-surface px-3 py-2.5 flex items-start gap-2 shimmer-hover"
              >
                <span className={cn(
                  "shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider",
                  ep.method === "GET"   && "bg-success-muted text-success",
                  ep.method === "POST"  && "bg-primary-muted text-primary",
                  ep.method === "PATCH" && "bg-warning/15 text-warning",
                )}>
                  {ep.method}
                </span>
                <div>
                  <div className="font-mono text-[11px] text-foreground">{ep.path}</div>
                  <div className="text-[10px] text-muted-foreground">{ep.desc}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </Reveal>
      </PageShell>
    </Layout>
  );
}
