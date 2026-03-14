import { cn } from "@/lib/utils";
import type { Status } from "@/lib/mockData";

const variants: Record<Status, string> = {
  draft:    "bg-muted text-muted-foreground border border-border",
  waiting:  "bg-warning/15 text-warning border border-warning/30",
  ready:    "bg-primary-muted text-primary border border-primary/20",
  done:     "bg-success-muted text-success border border-success/20",
  canceled: "bg-destructive-muted text-destructive border border-destructive/20",
};

const labels: Record<Status, string> = {
  draft:    "Draft",
  waiting:  "Waiting",
  ready:    "Ready",
  done:     "Done",
  canceled: "Canceled",
};

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider",
        variants[status],
        className
      )}
    >
      {labels[status]}
    </span>
  );
}
