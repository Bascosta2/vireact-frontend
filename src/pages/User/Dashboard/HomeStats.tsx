import { Link } from 'react-router-dom';
import type { AnalyticsOverview, AnalyticsRange } from '@/api/analytics';
import { Button } from '@/components/app/Button';
import { InfoTip, type GlossaryTerm } from '@/components/app/InfoTip';
import { CHART, formatCompact, formatNumber } from '@/components/charts/chart-theme';
import { cn } from '@/lib/utils';
import { formatAppDate } from '@/lib/video-file';

const RANGES: { id: AnalyticsRange; label: string }[] = [
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'all', label: 'All time' },
];

function Stat({ label, value, to, term, delta, comparison }: {
  label: string;
  value: string | number;
  to: string;
  term?: GlossaryTerm;
  delta?: number | null;
  comparison?: string;
}) {
  return (
    <div className="min-w-0 border-line px-3 py-3 even:border-l nth-[n+3]:border-t sm:px-4 lg:not-first:border-l lg:nth-[n+3]:border-t-0">
      <div className="app-label flex min-h-5 items-center gap-1 pointer-coarse:min-h-11">
        {label}
        {term && <InfoTip term={term} label={label.toLowerCase()} />}
      </div>
      <Link to={to} className="mt-1 flex flex-wrap items-baseline gap-x-2 hover:underline" title={comparison}>
        <span className="sr-only">{label}: </span>
        <span className="app-number">{value}</span>
        {delta != null && (
          <span className={cn('app-badge tabular', delta > 0 ? 'bg-success/10 text-success' : delta < 0 ? 'bg-danger/10 text-danger' : 'bg-surface-raised text-fg-muted')}>
            {delta > 0 ? '+' : ''}{delta}
            <span className="sr-only"> points {comparison}</span>
          </span>
        )}
      </Link>
    </div>
  );
}

// A calendar date without a timestamp must stay on that day in every time zone.
const pointDate = (date: string) => formatAppDate(date.length === 10 ? `${date}T12:00:00` : date);

/** One point per analysis, in the same order as Analytics. */
function ScoreTrend({ overview: { scoreSeries, kpis } }: { overview: AnalyticsOverview }) {
  if (scoreSeries.length < 3) return null;
  const first = scoreSeries[0];
  const last = scoreSeries[scoreSeries.length - 1];
  const x = (i: number) => (100 * i) / (scoreSeries.length - 1);
  const points = scoreSeries.map((p, i) => `${x(i)},${100 - p.score}`).join(' ');
  const facts = [
    ['Posts per week', kpis.postsPerWeek ?? '–'],
    ['Weeks in a row', kpis.weeklyStreak],
    ['Results logged', formatNumber(kpis.resultsLogged)],
  ];

  return (
    <section aria-labelledby="home-trend" className="border-t border-line">
      <h2 id="home-trend" className="app-section-title px-4 pt-4">Score over time</h2>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(210px,26%)]">
        <figure className="min-w-0 px-4 pt-5 pb-3">
          <div className="flex gap-3">
            <div aria-hidden="true" className="tabular -my-2 flex flex-col justify-between text-right text-xs text-fg-muted">
              <span>100</span><span>50</span><span>0</span>
            </div>
            <svg
              className="h-[100px] min-w-0 flex-1 overflow-visible"
              role="img"
              aria-label={`Scores for ${scoreSeries.length} videos, starting at ${first.score} and ending at ${last.score}. Best score ${kpis.bestScore}.`}
            >
              {[0, 25, 50, 75, 100].map((y) => (
                <line key={y} x2="100%" y1={y} y2={y} stroke={CHART.grid} />
              ))}
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible">
                <polyline points={points} fill="none" stroke={CHART.series1} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
              {scoreSeries.length <= 40 && scoreSeries.map((p, i) => (
                <circle key={p.videoId} cx={`${x(i)}%`} cy={100 - p.score} r="3" fill={CHART.series1}>
                  <title>{`${pointDate(p.date)}: ${p.score}`}</title>
                </circle>
              ))}
            </svg>
          </div>
          <figcaption className="mt-3 ml-8 flex justify-between gap-2 text-xs text-fg-muted">
            <time dateTime={first.date}>{pointDate(first.date)}</time>
            <time dateTime={last.date}>{pointDate(last.date)}</time>
          </figcaption>
        </figure>
        <dl className="grid grid-cols-3 gap-2 border-t border-line p-3 lg:grid-cols-1 lg:border-t-0 lg:border-l lg:px-5">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 lg:flex-row lg:items-center lg:justify-between">
              <dt className="app-label">{label}</dt>
              <dd className="tabular mt-auto font-medium lg:mt-0">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function MetricsWidget({ overview, range, onRange, onRetry }: {
  overview: AnalyticsOverview | null | undefined;
  range: AnalyticsRange;
  onRange: (r: AnalyticsRange) => void;
  onRetry: () => void;
}) {
  const kpis = overview?.kpis;
  const previous = RANGES.find((r) => r.id === range)?.label;
  return (
    <section aria-labelledby="home-metrics">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="home-metrics" className="app-section-title">Your stats</h2>
        <div role="group" aria-label="Date range" className="inline-flex rounded-md border border-control">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={range === r.id}
              onClick={() => onRange(r.id)}
              className="min-h-7 px-2 text-xs font-medium text-fg-muted first:rounded-l-md last:rounded-r-md hover:text-fg aria-pressed:bg-surface-raised aria-pressed:text-fg sm:px-3"
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {overview === undefined ? (
        <div role="status" className="app-panel grid grid-cols-2 gap-4 p-4 lg:grid-cols-4">
          <span className="sr-only">Loading your stats…</span>
          {[0, 1, 2, 3].map((id) => (
            <div key={id} aria-hidden="true" className="h-12 rounded bg-surface-raised" />
          ))}
        </div>
      ) : !overview || !kpis ? (
        <div role="alert" className="app-panel flex flex-wrap items-center justify-between gap-3 p-3">
          <p>We couldn’t load your stats.</p>
          <Button size="sm" variant="secondary" onClick={onRetry}>Try again</Button>
        </div>
      ) : (
        <div className="app-panel">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Average score"
              term="viralityScore"
              to="/analytics"
              value={kpis.avgScore ?? '–'}
              delta={range === 'all' ? null : kpis.scoreDelta}
              comparison={range !== 'all' && kpis.prevAvgScore != null ? `vs. ${kpis.prevAvgScore} in the previous ${previous}` : undefined}
            />
            <Stat label="Videos analyzed" to="/videos" value={formatNumber(kpis.videosAnalyzed)} />
            <Stat label="Real views" term="realViews" to="/analytics?tab=videos" value={formatCompact(kpis.viewsLogged)} />
            <Stat label="Best score" to="/videos?sort=score" value={kpis.bestScore ?? '–'} />
          </div>
          <ScoreTrend overview={overview} />
        </div>
      )}
    </section>
  );
}
