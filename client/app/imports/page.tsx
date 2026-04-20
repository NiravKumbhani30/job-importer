'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from '../../components/Header/Header';
import { StatsCards } from '../../components/StatsCards/StatsCards';
import { ImportHistoryTable } from '../../components/ImportHistoryTable/ImportHistoryTable';
import { FailureDrawer } from '../../components/FailureDrawer/FailureDrawer';
import { useSSE } from '../../hooks/useSSE';
import { getImportLogs, getImportStats, triggerImport } from '../../lib/apiClient';
import type { ImportLog, ImportSummaryStats, ImportProgressEvent } from '../../lib/types';

const PAGE_LIMIT = 20;

const inputClass =
  'min-w-[140px] cursor-pointer rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--ring)_32%,transparent)]';

export default function ImportsPage() {
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const [stats, setStats] = useState<ImportSummaryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTriggering, setIsTriggering] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ImportLog | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const sseRefetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchLogs = useCallback(
    async (pg = page) => {
      try {
        const result = await getImportLogs({
          page: pg,
          limit: PAGE_LIMIT,
          status: statusFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        });
        setLogs(result.data);
        setTotalPages(result.pages);
        setTotalLogs(result.total);
      } catch (err) {
        console.error('Failed to fetch logs:', err);
      }
    },
    [page, statusFilter, fromDate, toDate]
  );

  const fetchStats = useCallback(async () => {
    try {
      const result = await getImportStats();
      setStats(result.data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchLogs(1), fetchStats()]);
      setLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) {
      setPage(1);
      fetchLogs(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, fromDate, toDate]);

  useEffect(() => {
    if (!loading) fetchLogs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const scheduleRefetchFromSSE = useCallback(() => {
    if (sseRefetchTimerRef.current) clearTimeout(sseRefetchTimerRef.current);
    sseRefetchTimerRef.current = setTimeout(() => {
      sseRefetchTimerRef.current = null;
      void fetchLogs(page);
      void fetchStats();
    }, 400);
  }, [fetchLogs, fetchStats, page]);

  useEffect(
    () => () => {
      if (sseRefetchTimerRef.current) clearTimeout(sseRefetchTimerRef.current);
    },
    []
  );

  const handleSSEProgress = useCallback(
    (event: ImportProgressEvent) => {
      setLogs((prev) => {
        const hasMatch = prev.some((log) => log._id === event.importLogId);
        if (!hasMatch) scheduleRefetchFromSSE();
        return prev.map((log) => {
          if (log._id !== event.importLogId) return log;
          return {
            ...log,
            status: event.status,
            totalFetched: event.totalFetched ?? log.totalFetched,
            totalImported: event.totalImported ?? log.totalImported,
            newJobs: event.newJobs ?? log.newJobs,
            updatedJobs: event.updatedJobs ?? log.updatedJobs,
            failedJobs: event.failedJobs ?? log.failedJobs,
          };
        });
      });

      if (event.status === 'completed' || event.status === 'failed') {
        fetchStats();
      }
    },
    [fetchStats, scheduleRefetchFromSSE]
  );

  useSSE(handleSSEProgress);

  const handleTriggerAll = async () => {
    setIsTriggering(true);
    try {
      const result = await triggerImport();
      showToast(`Queued ${result.data.length} import jobs`);
      setTimeout(() => fetchLogs(1), 500);
    } catch (err) {
      showToast(`Failed to trigger imports: ${(err as Error).message}`);
    } finally {
      setIsTriggering(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleRefresh = () => {
    fetchLogs(page);
    fetchStats();
  };

  return (
    <>
      <Header onTrigger={handleTriggerAll} isTriggering={isTriggering} />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-8 py-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="mb-1 text-2xl font-bold tracking-tight text-foreground">Import History</h2>
            <p className="text-sm text-muted-foreground">
              {loading ? 'Loading…' : `${totalLogs.toLocaleString()} total import runs`}
            </p>
          </div>
          <button
            id="refresh-btn"
            type="button"
            className="cursor-pointer rounded-md border border-border bg-muted px-4 py-2 text-sm text-muted-foreground transition hover:border-border hover:bg-accent hover:text-foreground"
            onClick={handleRefresh}
            title="Refresh"
            aria-label="Refresh import history"
          >
            ↻ Refresh
          </button>
        </div>

        <StatsCards stats={stats} loading={loading} />

        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="status-filter">
              Status
            </label>
            <select
              id="status-filter"
              className={inputClass}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="from-date">
              From
            </label>
            <input
              id="from-date"
              type="date"
              className={`${inputClass} [color-scheme:light]`}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="to-date">
              To
            </label>
            <input
              id="to-date"
              type="date"
              className={`${inputClass} [color-scheme:light]`}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          {(statusFilter || fromDate || toDate) && (
            <button
              type="button"
              className="cursor-pointer self-end rounded-md border border-dashed border-border bg-transparent px-3.5 py-2 text-[0.8125rem] text-muted-foreground transition hover:border-destructive hover:text-destructive"
              onClick={() => {
                setStatusFilter('');
                setFromDate('');
                setToDate('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <ImportHistoryTable logs={logs} loading={loading} onRowClick={setSelectedLog} />

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              id="prev-page-btn"
              type="button"
              className="cursor-pointer rounded-md border border-border bg-muted px-4 py-2 text-sm text-muted-foreground transition hover:border-primary hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              ← Prev
            </button>
            <span className="text-sm tabular-nums text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <button
              id="next-page-btn"
              type="button"
              className="cursor-pointer rounded-md border border-border bg-muted px-4 py-2 text-sm text-muted-foreground transition hover:border-primary hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </main>

      <FailureDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />

      {toastMsg && (
        <div
          className="fixed bottom-8 left-1/2 z-[300] animate-toast-in whitespace-nowrap rounded-full border border-border bg-muted px-6 py-3 text-sm font-medium text-foreground shadow-lg"
          role="alert"
        >
          {toastMsg}
        </div>
      )}
    </>
  );
}
