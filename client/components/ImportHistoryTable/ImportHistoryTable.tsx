import { ImportLog } from '../../lib/types';
import { StatusBadge } from '../StatusBadge/StatusBadge';

interface ImportHistoryTableProps {
  logs: ImportLog[];
  loading: boolean;
  onRowClick: (log: ImportLog) => void;
}

function formatDuration(ms: number): string {
  if (!ms) return '—';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function truncateUrl(url: string, maxLen = 48): string {
  if (url.length <= maxLen) return url;
  return `${url.slice(0, maxLen)}…`;
}

const SKELETON_ROWS = 5;

const thBase =
  'whitespace-nowrap border-b border-border/60 bg-muted px-4 py-3.5 text-left text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground';

export function ImportHistoryTable({ logs, loading, onRowClick }: ImportHistoryTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border/60 bg-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" aria-label="Import history">
          <thead>
            <tr>
              <th scope="col" className={thBase}>
                Feed URL
              </th>
              <th scope="col" className={`${thBase} text-center`}>
                Status
              </th>
              <th scope="col" className={`${thBase} text-right`} title="Jobs inserted (new + updated)">
                Total
              </th>
              <th scope="col" className={`${thBase} text-right`}>
                New
              </th>
              <th scope="col" className={`${thBase} text-right`}>
                Updated
              </th>
              <th scope="col" className={`${thBase} text-right`}>
                Failed
              </th>
              <th scope="col" className={`${thBase} text-right`}>
                Duration
              </th>
              <th scope="col" className={thBase}>
                Timestamp
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && logs.length === 0 ? (
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-border/60 last:border-b-0">
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-[60%] rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-[70px] rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-10 rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-10 rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-10 rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-10 rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-[50px] rounded" />
                  </td>
                  <td className="p-4">
                    <div className="skeleton h-[18px] w-[100px] rounded" />
                  </td>
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-[0.9375rem] text-muted-foreground">No import history yet.</p>
                    <p className="text-sm text-muted-foreground/70">
                      Click &quot;Trigger All Imports&quot; to start your first run.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              logs.map((log, idx) => (
                <tr
                  key={log._id}
                  className="animate-row-enter cursor-pointer border-b border-border/60 transition-colors last:border-b-0 hover:bg-accent/80"
                  style={{ animationDelay: `${idx * 30}ms` }}
                  onClick={() => onRowClick(log)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Import log for feed ${log.fileName}`}
                  onKeyDown={(e) => e.key === 'Enter' && onRowClick(log)}
                >
                  <td className="px-4 py-3.5 align-middle text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.8125rem] text-foreground" title={log.fileName}>
                        {truncateUrl(log.fileName)}
                      </span>
                      {log.failedJobs > 0 && (
                        <span className="shrink-0 rounded bg-warning/15 px-1 text-[0.65rem] font-semibold text-warning" title="Failures (open row for details)">
                          !
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center align-middle text-muted-foreground">
                    <StatusBadge status={log.status} />
                  </td>
                  <td
                    className="px-4 py-3.5 text-right align-middle text-sm font-medium tabular-nums text-muted-foreground"
                    title={`${log.totalImported.toLocaleString()} inserted from ${log.totalFetched.toLocaleString()} fetched`}
                  >
                    {log.totalImported.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle text-sm font-medium tabular-nums text-success">
                    {log.newJobs.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle text-sm font-medium tabular-nums text-warning">
                    {log.updatedJobs.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle text-sm font-medium tabular-nums text-muted-foreground">
                    {log.failedJobs > 0 ? (
                      <span className="text-destructive">{log.failedJobs.toLocaleString()}</span>
                    ) : (
                      '0'
                    )}
                  </td>
                  <td className="font-mono px-4 py-3.5 text-right align-middle text-sm font-medium tabular-nums text-muted-foreground">
                    {formatDuration(log.duration)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-middle text-[0.8125rem] text-muted-foreground">
                    {formatDate(log.timestamp)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
