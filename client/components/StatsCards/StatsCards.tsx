import { ImportSummaryStats } from '../../lib/types';

interface StatsCardsProps {
  stats: ImportSummaryStats | null;
  loading: boolean;
}

interface StatCardItem {
  label: string;
  value: number | string;
  accent: 'primary' | 'info' | 'success' | 'warning' | 'destructive';
}

const ACCENT_BORDER: Record<StatCardItem['accent'], string> = {
  primary: 'border-l-primary',
  info: 'border-l-info',
  success: 'border-l-success',
  warning: 'border-l-warning',
  destructive: 'border-l-destructive',
};

export function StatsCards({ stats, loading }: StatsCardsProps) {
  const cards: StatCardItem[] = [
    { label: 'Total Runs', value: stats?.totalRuns ?? 0, accent: 'primary' },
    { label: 'Jobs Fetched', value: stats?.totalFetched ?? 0, accent: 'info' },
    { label: 'New Jobs', value: stats?.totalNew ?? 0, accent: 'success' },
    { label: 'Updated', value: stats?.totalUpdated ?? 0, accent: 'warning' },
    { label: 'Failed', value: stats?.totalFailed ?? 0, accent: 'destructive' },
  ];

  return (
    <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`flex animate-stat-card items-center gap-4 rounded-lg border border-border/60 bg-card p-5 transition hover:-translate-y-0.5 hover:border-border hover:shadow-md ${ACCENT_BORDER[card.accent]} border-l-[3px]`}
        >
          <div className="flex flex-col gap-0.5">
            {loading ? (
              <div className="skeleton mb-1 h-7 w-20" />
            ) : (
              <span className="text-2xl font-bold tabular-nums tracking-tight text-card-foreground">
                {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
              </span>
            )}
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {card.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
