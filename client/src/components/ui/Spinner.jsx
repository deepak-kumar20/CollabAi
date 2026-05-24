import clsx from 'clsx';

/**
 * Two concentric tickmarks that rotate at different speeds — like a
 * mechanical typewriter striker, not a generic spinner.
 */
export default function Spinner({ className = 'h-5 w-5', tone = 'ink' }) {
  const color = tone === 'cream'
    ? 'rgb(251 248 241)'
    : tone === 'marigold'
    ? 'rgb(230 164 22)'
    : 'rgb(12 9 7)';
  return (
    <span className={clsx('relative inline-block', className)} aria-label="Loading">
      <span
        className="absolute inset-0 animate-spin"
        style={{
          borderRadius: '999px',
          border: `1.5px solid ${color}`,
          borderRightColor: 'transparent',
          borderBottomColor: 'transparent',
          animationDuration: '0.9s',
        }}
      />
      <span
        className="absolute inset-1 animate-spin"
        style={{
          borderRadius: '999px',
          border: `1.5px solid ${color}`,
          borderLeftColor: 'transparent',
          borderTopColor: 'transparent',
          animationDirection: 'reverse',
          animationDuration: '1.4s',
          opacity: 0.5,
        }}
      />
    </span>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-cream-50">
      <div className="flex flex-col items-center gap-4">
        <Spinner className="h-8 w-8" tone="marigold" />
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
          Loading the studio
        </span>
      </div>
    </div>
  );
}
