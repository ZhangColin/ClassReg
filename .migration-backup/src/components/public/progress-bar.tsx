import { clsx } from "clsx";

export function ProgressBar({
  value,
  max,
  label,
  tone = "primary",
  compact = false,
}: {
  value: number;
  max: number;
  label: string;
  tone?: "primary" | "muted";
  compact?: boolean;
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="space-y-2" aria-label={label}>
      <div className="flex items-end justify-between gap-4 text-sm text-muted">
        <span>{label}</span>
        <span className={clsx("font-semibold", tone === "primary" ? "text-vermilion" : "text-tertiary")}>
          <span className={compact ? "text-sm" : "text-lg"}>{value}</span>
          <span className="mx-1 text-muted">/</span>
          <span className="text-muted">{max}</span>
          <span className="ml-1">人</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-container">
        <div
          className={clsx(
            "h-full rounded-full transition-all",
            tone === "primary" ? "bg-vermilion" : "bg-tertiary",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
