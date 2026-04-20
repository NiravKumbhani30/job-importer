import { ImportStatus } from '../../lib/types';

const STATUS_CONFIG: Record<ImportStatus, { label: string; className: string; dot: boolean }> = {
  pending: {
    label: 'Pending',
    className: 'border border-border/80 bg-muted/50 text-muted-foreground',
    dot: false,
  },
  running: {
    label: 'Running',
    className: 'border border-[var(--warning-border)] bg-[var(--warning-bg)] text-warning',
    dot: true,
  },
  completed: {
    label: 'Completed',
    className: 'border border-[var(--success-border)] bg-[var(--success-bg)] text-success',
    dot: false,
  },
  failed: {
    label: 'Failed',
    className:
      'border border-[color-mix(in_oklch,var(--destructive)_32%,transparent)] bg-[color-mix(in_oklch,var(--destructive)_14%,transparent)] text-destructive',
    dot: false,
  },
};

interface StatusBadgeProps {
  status: ImportStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${config.className}`}
    >
      {config.dot && (
        <span className="size-1.5 shrink-0 rounded-full bg-warning animate-badge-pulse" />
      )}
      {config.label}
    </span>
  );
}
