import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface PageShellProps { children: ReactNode; className?: string; }

export function PageShell({ children, className }: PageShellProps) {
  return <div className={cn("p-5 space-y-5 relative", className)}>{children}</div>;
}

interface SectionProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  glow?: boolean;
}

export function Section({ title, description, actions, children, className, glow = false }: SectionProps) {
  return (
    <div
      className={cn(
        "rounded-md border border-border bg-card overflow-hidden relative group transition-all duration-200",
        className
      )}
      style={{ boxShadow: "0 1px 4px hsl(24 30% 50% / 0.05)" }}
    >
      {/* Subtle hover gradient overlay */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-md"
        style={{ background: "radial-gradient(ellipse 60% 40% at 50% 0%, hsl(24 95% 50% / 0.025), transparent)" }}
      />

      {(title || actions) && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-border relative">
          {/* Left orange accent bar */}
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2.5">
                <div
                  className="h-3.5 w-0.5 rounded-full shrink-0"
                  style={{ background: "linear-gradient(180deg, hsl(24 95% 50%), hsl(28 100% 62%))" }}
                />
                {title}
              </h2>
            )}
            {description && (
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5 pl-3">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

interface TableActionButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "ghost" | "danger";
  className?: string;
}

export function TableActionButton({ children, onClick, variant = "default", className }: TableActionButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.025 }}
      whileTap={{ scale: 0.96 }}
      className={cn(
        "flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-all duration-150 relative overflow-hidden",
        variant === "default" && "border border-border bg-background text-foreground hover:border-primary/30 hover:text-primary",
        variant === "ghost"   && "text-muted-foreground hover:text-primary",
        variant === "danger"  && "border border-destructive/30 text-destructive hover:bg-destructive-muted",
        className
      )}
      style={variant === "primary" ? {
        background: "linear-gradient(135deg, hsl(24 95% 48%), hsl(28 100% 56%))",
        color: "white",
        boxShadow: "0 2px 12px hsl(24 95% 50% / 0.35)",
        border: "none",
      } : variant === "default" ? {
        background: "hsl(var(--background))",
      } : {}}
    >
      {variant === "primary" && (
        <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity"
          style={{ background: "linear-gradient(135deg, hsl(24 95% 52%), hsl(28 100% 60%))" }} />
      )}
      <span className="relative z-10 flex items-center gap-1.5">{children}</span>
    </motion.button>
  );
}

export function EmptyState({ icon, title, description }: {
  icon?: ReactNode; title: string; description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
      {icon && <div className="text-muted-foreground mb-1 opacity-40">{icon}</div>}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="text-xs text-muted-foreground font-mono">{description}</p>}
    </div>
  );
}
