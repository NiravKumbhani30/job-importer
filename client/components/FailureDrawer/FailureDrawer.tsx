import { ImportLog, FailureReason } from '../../lib/types';
import { StatusBadge } from '../StatusBadge/StatusBadge';

interface FailureDrawerProps {
  log: ImportLog | null;
  onClose: () => void;
}

export function FailureDrawer({ log, onClose }: FailureDrawerProps) {
  if (!log) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[200] animate-overlay-in bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
        onKeyDown={(e) => e.key === 'Enter' && onClose()}
        onKeyUp={(e) => e.key === 'Enter' && onClose()}
        onKeyPress={(e) => e.key === 'Enter' && onClose()}
      />
      <aside
        className="fixed inset-y-0 right-0 z-[201] flex w-[min(540px,95vw)] animate-drawer-in flex-col overflow-y-auto border-l border-border bg-muted"
        role="dialog"
        aria-modal="true"
        aria-label="Import log details"
      >
        <div className="sticky top-0 z-[1] flex items-start justify-between border-b border-border/60 bg-muted p-6">
          <div>
            <h2 className="mb-1 text-lg font-bold text-foreground">Import Details</h2>
            <p className="max-w-[380px] break-all font-mono text-xs text-muted-foreground" title={log.fileName}>
              {log.fileName}
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 cursor-pointer rounded-sm border-0 bg-transparent px-2 py-1 text-base text-muted-foreground transition hover:bg-accent hover:text-foreground"
            onClick={onClose}
            aria-label="Close"
            id="drawer-close-btn"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-border/60 px-6 py-5">
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Status</span>
            <StatusBadge status={log.status} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
              Total inserted
            </span>
            <span className="text-base font-semibold tabular-nums text-foreground">{log.totalImported.toLocaleString()}</span>
            <span className="text-[0.65rem] text-muted-foreground/80">
              {log.totalFetched.toLocaleString()} fetched from feed
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">New</span>
            <span className="text-base font-semibold tabular-nums text-success">{log.newJobs.toLocaleString()}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Updated</span>
            <span className="text-base font-semibold tabular-nums text-warning">{log.updatedJobs.toLocaleString()}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Failed</span>
            <span className="text-base font-semibold tabular-nums text-destructive">{log.failedJobs.toLocaleString()}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">Timestamp</span>
            <span className="text-base font-semibold tabular-nums text-foreground">
              {new Date(log.timestamp).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col px-6 py-5">
          <h3 className="mb-4 flex items-center gap-2 text-[0.9375rem] font-semibold text-foreground">
            Failure Details
            {log.failureReasons.length > 0 && (
              <span className="rounded-full border border-[color-mix(in_oklch,var(--destructive)_32%,transparent)] bg-[color-mix(in_oklch,var(--destructive)_14%,transparent)] px-1.5 py-px text-[0.7rem] text-destructive">
                {log.failureReasons.length}
              </span>
            )}
          </h3>

          {log.failureReasons.length === 0 ? (
            <div className="rounded-md border border-[var(--success-border)] bg-[var(--success-bg)] p-6 text-[0.9375rem] text-success">
              <p>No failures recorded for this import.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {log.failureReasons.map((f: FailureReason, i: number) => (
                <div
                  key={`failure-${i}`}
                  className="rounded-md border border-[color-mix(in_oklch,var(--destructive)_32%,transparent)] bg-card p-3.5"
                >
                  <div className="mb-2 flex flex-col gap-0.5">
                    {f.jobTitle && <span className="text-sm font-semibold text-foreground">{f.jobTitle}</span>}
                    {f.jobGuid && (
                      <code className="break-all font-mono text-[0.7rem] text-muted-foreground">
                        {f.jobGuid.slice(0, 60)}
                      </code>
                    )}
                  </div>
                  <p className="text-[0.8125rem] leading-relaxed text-destructive">{f.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
