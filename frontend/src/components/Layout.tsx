import { useEffect, useState, type ReactNode, useRef } from "react";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { CustomCursor } from "./CustomCursor";
import { AmbientBackground } from "./AmbientBackground";
import { Sun, Moon, Command, Bell, Activity } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { mockLedger } from "@/lib/mockData";

function TopBar({ title, subtitle, onCmdK, actions }: {
  title: string; subtitle?: string; onCmdK: () => void; actions?: ReactNode;
}) {
  const { theme, toggle } = useTheme();
  const [tick, setTick] = useState(0);

  // Simulate live activity
  useEffect(() => {
    const id = setInterval(() => setTick(v => v + 1), 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="flex h-13 items-center justify-between border-b border-border px-5 gap-4 sticky top-0 z-30 h-12"
      style={{ background: "hsl(var(--background) / 0.92)", backdropFilter: "blur(12px)" }}
    >
      {/* Left — breadcrumb style */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-mono text-[11px] text-muted-foreground">CoreInventory</span>
        <span className="text-muted-foreground/40 font-mono text-[11px]">/</span>
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-foreground truncate tracking-tight leading-none">{title}</h1>
          {subtitle && (
            <p className="text-[10px] text-muted-foreground font-mono truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 shrink-0">
        {actions}

        {/* Live ticker */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tick}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.3 }}
            className="hidden md:flex items-center gap-1.5 rounded border border-success/20 bg-success-muted px-2 py-0.5"
          >
            <Activity size={10} className="text-success" />
            <span className="font-mono text-[10px] text-success">Live</span>
          </motion.div>
        </AnimatePresence>

        {/* Cmd+K */}
        <button
          onClick={onCmdK}
          className="hidden sm:flex items-center gap-1.5 rounded border border-border bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-primary-muted hover:text-primary hover:border-primary/30 transition-all duration-150"
        >
          <Command size={11} />
          <span className="font-mono text-[10px]">K</span>
        </button>

        {/* Notifications */}
        <button className="relative flex h-8 w-8 items-center justify-center rounded hover:bg-primary-muted transition-colors group">
          <Bell size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
          <span className="absolute right-1.5 top-1.5 flex">
            <span className="absolute h-2 w-2 rounded-full bg-primary opacity-75 animate-ping-slow" />
            <span className="h-2 w-2 rounded-full bg-primary" />
          </span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="relative flex h-8 w-8 items-center justify-center rounded overflow-hidden group"
          aria-label="Toggle theme"
        >
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity rounded"
            style={{ background: "linear-gradient(135deg, hsl(24 95% 50% / 0.12), hsl(28 100% 60% / 0.12))" }} />
          <AnimatePresence mode="wait">
            {theme === "dark" ? (
              <motion.div key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <Sun size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
              </motion.div>
            ) : (
              <motion.div key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <Moon size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>
    </header>
  );
}

export function Layout({ title, subtitle, children, actions }: {
  title: string; subtitle?: string; children: ReactNode; actions?: ReactNode;
}) {
  const [cmdOpen, setCmdOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: mainRef });
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen(v => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="flex min-h-screen bg-background relative">
      <AmbientBackground />
      <CustomCursor />
      <Sidebar />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      <div className="flex flex-col flex-1 pl-14 min-w-0 relative z-10">
        {/* Orange scroll progress bar */}
        <motion.div
          style={{
            scaleX,
            transformOrigin: "0% 50%",
          }}
          className="fixed top-0 left-14 right-0 h-[2px] z-50"
        >
          <div className="h-full w-full" style={{ background: "linear-gradient(90deg, hsl(24 95% 50%), hsl(28 100% 60%), hsl(40 100% 60%))" }} />
          {/* Glow dot at leading edge */}
          <motion.div
            style={{
              x: useTransform(scaleX, v => `${v * 100}%`),
              background: "hsl(28 100% 62%)",
              boxShadow: "0 0 8px 3px hsl(24 95% 50% / 0.8)",
              top: "50%",
              transform: "translateY(-50%) translateX(-50%)",
            }}
            className="absolute h-2 w-2 rounded-full"
          />
        </motion.div>

        <TopBar title={title} subtitle={subtitle} onCmdK={() => setCmdOpen(true)} actions={actions} />

        <main ref={mainRef} className="flex-1 overflow-auto scrollbar-thin">
          {children}
        </main>

        {/* Enhanced Status bar */}
        <div className="h-7 border-t border-border flex items-center px-4 gap-5 shrink-0"
          style={{ background: "hsl(var(--surface))" }}>
          <StatusDot color="success" label="PostgreSQL · Connected" />
          <StatusDot color="primary" label="Redis · Synced" />
          <StatusDot color="warning" label={`${mockLedger.length} ledger entries`} />
          <div className="ml-auto flex items-center gap-3">
            <span className="font-mono text-[10px] text-muted-foreground/60">
              Node.js · TypeScript · BullMQ
            </span>
            <span className="font-mono text-[10px] text-muted-foreground font-bold">CoreInventory v2.4.1</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusDot({ color, label }: { color: "success" | "primary" | "warning"; label: string }) {
  const colors = {
    success: "bg-success",
    primary: "bg-primary",
    warning: "bg-warning",
  };
  return (
    <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1.5">
      <span className={`relative flex h-1.5 w-1.5`}>
        <span className={`animate-ping-slow absolute inline-flex h-full w-full rounded-full ${colors[color]} opacity-50`} />
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${colors[color]}`} />
      </span>
      {label}
    </span>
  );
}
