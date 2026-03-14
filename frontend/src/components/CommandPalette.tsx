import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Command, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  path: string;
  shortcut?: string;
}

const commands: CommandItem[] = [
  { id: "dashboard",   label: "Dashboard",           description: "KPIs & overview",       path: "/",           shortcut: "D" },
  { id: "products",    label: "Products",             description: "Manage SKUs",            path: "/products",   shortcut: "P" },
  { id: "stock",       label: "Current Stock",        description: "Stock by location",      path: "/stock",      shortcut: "S" },
  { id: "ledger",      label: "Stock Ledger",         description: "Immutable audit trail",  path: "/ledger",     shortcut: "L" },
  { id: "receipts",    label: "Receipts",             description: "Incoming inventory",     path: "/receipts"  },
  { id: "deliveries",  label: "Deliveries",           description: "Outgoing inventory",     path: "/deliveries"},
  { id: "transfers",   label: "Internal Transfers",   description: "Move between locations", path: "/transfers" },
  { id: "adjustments", label: "Stock Adjustments",    description: "Variance corrections",   path: "/adjustments"},
  { id: "warehouses",  label: "Warehouses",           description: "Locations & zones",      path: "/warehouses" },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const filtered = commands.filter(
    c =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      (c.description?.toLowerCase().includes(query.toLowerCase()) ?? false)
  );

  const go = useCallback(
    (path: string) => {
      navigate(path);
      onClose();
      setQuery("");
    },
    [navigate, onClose]
  );

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.15 }}
            className="fixed left-1/2 top-[20%] z-50 w-full max-w-lg -translate-x-1/2 overflow-hidden rounded-md border border-border bg-card shadow-lg"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search size={15} className="text-muted-foreground shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search commands…"
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <kbd className="hidden sm:flex items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-72 overflow-y-auto scrollbar-thin py-1">
              {filtered.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No results for "{query}"
                </div>
              )}
              {filtered.map(item => (
                <button
                  key={item.id}
                  onClick={() => go(item.path)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/50 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{item.label}</div>
                    {item.description && (
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    )}
                  </div>
                  {item.shortcut && (
                    <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {item.shortcut}
                    </kbd>
                  )}
                  <ArrowRight size={12} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>

            {/* Footer */}
            <div className="border-t border-border px-4 py-2 flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                <Command size={10} />
                <span>K to open</span>
              </div>
              <div className="text-[10px] text-muted-foreground font-mono">↵ to navigate</div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
