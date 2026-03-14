import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Package, Layers, BookOpen,
  ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight,
  Sliders, Warehouse,
} from "lucide-react";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard",   path: "/" },
  { icon: Package,         label: "Products",    path: "/products" },
  { icon: Layers,          label: "Stock",       path: "/stock" },
  { icon: BookOpen,        label: "Ledger",      path: "/ledger" },
  { icon: ArrowDownToLine, label: "Receipts",    path: "/receipts" },
  { icon: ArrowUpFromLine, label: "Deliveries",  path: "/deliveries" },
  { icon: ArrowLeftRight,  label: "Transfers",   path: "/transfers" },
  { icon: Sliders,         label: "Adjustments", path: "/adjustments" },
  { icon: Warehouse,       label: "Warehouses",  path: "/warehouses" },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-14 z-40 flex flex-col items-center py-4 gap-1"
      style={{
        background: "hsl(var(--sidebar-background))",
        borderRight: "1px solid hsl(var(--sidebar-border))",
      }}
    >
      {/* Logo mark */}
      <motion.div
        whileHover={{ scale: 1.1, rotate: 3 }}
        whileTap={{ scale: 0.95 }}
        className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg cursor-none"
        style={{
          background: "linear-gradient(135deg, hsl(24 95% 48%), hsl(28 100% 58%))",
          boxShadow: "0 3px 14px hsl(24 95% 50% / 0.5), 0 0 0 1px hsl(24 95% 50% / 0.2)",
        }}
      >
        <span className="font-mono text-[11px] font-black text-white tracking-tighter select-none">CI</span>
      </motion.div>

      {/* Divider */}
      <div className="w-6 h-px mb-2" style={{ background: "hsl(var(--sidebar-border))" }} />

      <nav className="w-full px-2 flex flex-col gap-0.5">
        {navItems.map(({ icon: Icon, label, path }) => {
          const active = path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

          return (
            <NavLink key={path} to={path} className="block">
              <motion.button
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.91 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
                className="group relative flex w-full items-center justify-center h-10 rounded-md overflow-hidden"
              >
                {/* Active background */}
                <AnimatePresence>
                  {active && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-md"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      style={{
                        background: "linear-gradient(135deg, hsl(24 95% 50%), hsl(28 100% 58%))",
                        boxShadow: "0 2px 12px hsl(24 95% 50% / 0.4)",
                      }}
                    />
                  )}
                </AnimatePresence>

                {/* Hover bg (non-active) */}
                {!active && (
                  <div className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                    style={{ background: "hsl(var(--sidebar-accent))" }} />
                )}

                <Icon
                  size={17}
                  strokeWidth={active ? 2.3 : 1.8}
                  className={cn("relative z-10 transition-colors duration-150",
                    active ? "text-white" : "text-sidebar-foreground group-hover:text-foreground"
                  )}
                />

                {/* Tooltip */}
                <motion.div
                  initial={{ opacity: 0, x: -6, scale: 0.92 }}
                  whileHover={{ opacity: 1, x: 0, scale: 1 }}
                  className="pointer-events-none absolute left-[calc(100%+8px)] z-50 whitespace-nowrap rounded-md border border-border px-2.5 py-1.5 text-xs font-medium shadow-md"
                  style={{
                    background: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    boxShadow: "0 4px 16px hsl(0 0% 0% / 0.12)",
                  }}
                >
                  {label}
                  {/* Arrow */}
                  <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent"
                    style={{ borderRightColor: "hsl(var(--border))" }} />
                </motion.div>
              </motion.button>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom accent */}
      <div className="mt-auto flex flex-col items-center gap-2">
        <div className="w-0.5 h-8 rounded-full" style={{
          background: "linear-gradient(180deg, transparent, hsl(24 95% 50% / 0.5), transparent)"
        }} />
      </div>
    </aside>
  );
}
