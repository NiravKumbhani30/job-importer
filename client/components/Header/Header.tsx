interface HeaderProps {
  onTrigger: () => void;
  isTriggering: boolean;
}

export function Header({ onTrigger, isTriggering }: HeaderProps) {
  return (
    <header className="sticky top-0 z-[100] border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-8">
        <div className="flex items-center gap-3">
          <div className="flex items-center drop-shadow-[0_0_8px_color-mix(in_oklch,var(--ring)_35%,transparent)]">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
              <rect width="28" height="28" rx="8" fill="url(#header-grad)" />
              <path
                d="M8 14h12M14 8l6 6-6 6"
                stroke="var(--primary-foreground)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="header-grad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop stopColor="var(--primary)" />
                  <stop offset="1" stopColor="var(--muted-foreground)" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">Job Importer</h1>
            <p className="text-xs font-normal text-muted-foreground">Admin Dashboard</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5" aria-label="System online">
            <span className="size-2 shrink-0 rounded-full bg-success animate-live-pulse" />
            <span className="text-xs font-medium text-success">Live</span>
          </div>
          <button
            id="trigger-import-all-btn"
            type="button"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-px hover:brightness-[1.06] hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={onTrigger}
            disabled={isTriggering}
          >
            {isTriggering ? (
              <>
                <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-primary-foreground/35 border-t-primary-foreground" />
                Queuing…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Trigger All Imports
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
