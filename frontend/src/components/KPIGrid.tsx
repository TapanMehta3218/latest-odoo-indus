import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { KPI } from "@/lib/mockData";
import { useRef } from "react";
import { useCountUp, formatCountUp } from "@/hooks/useCountUp";

const trendConfig = {
  up:      { icon: TrendingUp,   className: "text-success" },
  down:    { icon: TrendingDown, className: "text-destructive" },
  neutral: { icon: Minus,        className: "text-muted-foreground" },
};

function parseNumericValue(value: string | number): number {
  const str = String(value).replace(/[%,$,]/g, "").replace(/,/g, "");
  return parseFloat(str) || 0;
}

interface KPICardProps {
  kpi: KPI;
  index: number;
}

export function KPICard({ kpi, index }: KPICardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { once: true, margin: "-20px 0px" });

  const numericEnd = parseNumericValue(kpi.value);
  const hasDecimals = String(kpi.value).includes(".");
  const { ref: countRef, count } = useCountUp(numericEnd, 1000 + index * 120, hasDecimals ? 1 : 0);

  const { icon: TrendIcon, className: trendClass } = trendConfig[kpi.trend];

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ delay: index * 0.055, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4, scale: 1.015 }}
      className="group relative rounded-md border border-border bg-card p-4 flex flex-col gap-2 overflow-hidden cursor-none"
      style={{
        boxShadow: "0 1px 3px hsl(24 30% 50% / 0.06)",
        transition: "box-shadow 0.2s ease, border-color 0.2s ease, transform 0.2s ease",
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 28px hsl(24 95% 50% / 0.16)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "hsl(24 95% 50% / 0.35)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 1px 3px hsl(24 30% 50% / 0.06)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "";
      }}
    >
      {/* Animated gradient top border */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: "linear-gradient(90deg, hsl(24 95% 50%), hsl(28 100% 62%), hsl(24 95% 50%))" }}
      />

      {/* Background glow on hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-md"
        style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(24 100% 50% / 0.04), transparent)" }}
      />

      <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider relative z-10">
        {kpi.label}
      </span>

      {/* Animated count-up number */}
      <span ref={countRef} className="text-[26px] font-bold font-mono text-foreground tracking-tight tabular-nums relative z-10 leading-none">
        {formatCountUp(kpi.value, count)}
      </span>

      <div className={cn("flex items-center gap-1 text-[11px] font-mono relative z-10", trendClass)}>
        <TrendIcon size={11} />
        <span>
          {kpi.delta > 0 ? "+" : ""}{kpi.delta}{kpi.unit ?? ""}
          {" "}<span className="text-muted-foreground">vs last period</span>
        </span>
      </div>
    </motion.div>
  );
}

export function KPIGrid({ kpis }: { kpis: KPI[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {kpis.map((kpi, i) => <KPICard key={kpi.label} kpi={kpi} index={i} />)}
    </div>
  );
}
