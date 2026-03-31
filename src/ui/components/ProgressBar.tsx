interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  showValue?: boolean;
  invertThresholds?: boolean;
  size?: "sm" | "md";
}

export function ProgressBar({
  value,
  max,
  label,
  showValue = true,
  invertThresholds,
  size = "md",
}: ProgressBarProps) {
  const pct = Math.min((value / max) * 100, 100);

  let colorClass: string;
  if (invertThresholds) {
    colorClass =
      pct <= 25
        ? "bg-gradient-to-r from-red-600 to-red-500"
        : pct <= 50
          ? "bg-gradient-to-r from-yellow-600 to-yellow-500"
          : "bg-gradient-to-r from-emerald-600 to-emerald-500";
  } else {
    colorClass =
      pct >= 85
        ? "bg-gradient-to-r from-red-600 to-red-500"
        : pct >= 60
          ? "bg-gradient-to-r from-yellow-600 to-yellow-500"
          : "bg-gradient-to-r from-emerald-600 to-emerald-500";
  }

  const pulse = invertThresholds && pct <= 25;
  const height = size === "sm" ? "h-1.5" : "h-2.5";

  return (
    <div className="flex items-center gap-2">
      {label && (
        <span className="text-[var(--text-secondary)] text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          {label}
        </span>
      )}
      <div className={`progress-track ${height} w-full min-w-12`}>
        <div
          className={`progress-fill h-full ${colorClass} ${pulse ? "animate-pulse-hp" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showValue && (
        <span className="text-[var(--text-primary)] text-xs font-mono tabular-nums whitespace-nowrap opacity-80">
          {value}/{max}
        </span>
      )}
    </div>
  );
}
