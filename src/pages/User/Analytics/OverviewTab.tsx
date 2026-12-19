import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, BarChart3, Minus, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getAnalyticsOverview, apiErrorMessage, type AnalyticsOverview, type AnalyticsRange, type CheckId } from '@/api/analytics';
import { Select } from '@/components/app/Select';
import { Skeleton } from '@/components/app/Skeleton';
import { EmptyState } from '@/components/app/EmptyState';
import { ButtonLink } from '@/components/app/Button';
import { ChartCard, LegendKey, TooltipBox } from '@/components/charts/ChartCard';
import { AXIS_PROPS, CHART, GRID_PROPS, formatChartDate, formatCompact, formatNumber, formatShortDate } from '@/components/charts/chart-theme';
import { displayVideoTitle, scoreWord } from '@/lib/video-file';
import { cn } from '@/lib/utils';
import { CHECK_LABELS, OUTCOME_GLYPH, OUTCOME_META } from './labels';
import { AverageScore, OverviewSummary, ResultsNotice } from './OverviewSummary';
import type { OpenLog } from './index';

const RANGE_OPTIONS = [
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

const MIN_FOR_TRENDS = 3;

function Delta({ value, suffix = '' }: { value: number | null; suffix?: string }) {
  if (value == null) return null;
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  const word = value > 0 ? 'up' : value < 0 ? 'down' : 'no change';
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium', value > 0 ? 'text-success' : value < 0 ? 'text-warning' : 'text-fg-muted')}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">{word} </span>
      {value > 0 ? '+' : ''}
      {value}
      {suffix}
    </span>
  );
}

const title = (t: string) => displayVideoTitle(t);

/** Plain-language read of a rank correlation. */
const describeDriver = (metric: string, rho: number) => {
  const strength = Math.abs(rho) >= 0.6 ? 'strongly' : Math.abs(rho) >= 0.3 ? 'clearly' : 'slightly';
  const name = CHECK_LABELS[metric as CheckId] ?? metric;
  return rho >= 0
    ? `Your videos with a higher ${name.toLowerCase()} score ${strength} got more views.`
    : `A higher ${name.toLowerCase()} score has not meant more views for you yet.`;
};

export default function OverviewTab({ onLog, dataVersion, onShowVideos }: { onLog: OpenLog; dataVersion: number; onShowVideos: () => void }) {
  const navigate = useNavigate();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logScale, setLogScale] = useState(false);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    getAnalyticsOverview(range)
      .then((d) => id === request.current && setData(d))
      .catch((err) => id === request.current && setError(apiErrorMessage(err, 'Could not load your analytics. Try again.')))
      .finally(() => id === request.current && setLoading(false));
  }, [range, dataVersion]);

  const scorePoints = useMemo(
    () => (data?.scoreSeries ?? []).map((p, i) => ({ ...p, i, label: formatShortDate(p.date), title: title(p.title) })),
    [data]
  );
  const viewBars = useMemo(
    () => (data?.viewsSeries ?? []).map((r) => ({ ...r, label: formatShortDate(r.date), title: title(r.title), plotViews: Math.max(1, r.views) })),
    [data]
  );
  const selected = viewBars.find((r) => r.videoId === selectedPost) ?? null;

  if (!data && loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-72 md:h-28" />
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (!data) {
    return (
      <p role="alert" className="app-panel p-4 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (data.totals.videos === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-10 w-10" aria-hidden="true" />}
        title="Your progress shows up here"
        body="Analyze your first video. Every analysis adds a point to your score trend, and every result you log teaches your predictions and your plan what works for your account."
        action={
          <ButtonLink to="/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New analysis
          </ButtonLink>
        }
      />
    );
  }

  const { kpis, accuracy } = data;
  const fewVideos = data.scoreSeries.length < MIN_FOR_TRENDS;
  const predictionRows = data.predictions.slice(-10);
  const domainMin = Math.max(1, Math.min(...predictionRows.flatMap((r) => [r.low ?? r.actual, Math.max(1, r.actual)])) / 2);
  const domainMax = Math.max(10, ...predictionRows.flatMap((r) => [r.high ?? r.actual, r.actual])) * 2;
  const logPos = (v: number) => ((Math.log10(Math.max(v, domainMin)) - Math.log10(domainMin)) / (Math.log10(domainMax) - Math.log10(domainMin))) * 100;

  return (
    <div className={cn('space-y-6 transition-opacity duration-200', loading && 'opacity-60')} aria-busy={loading}>
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2>Performance</h2>
          <Select id="analytics-range" label="Time range" value={range} options={RANGE_OPTIONS} onChange={(v) => setRange(v as AnalyticsRange)} className="w-40 flex-none" />
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <OverviewSummary kpis={kpis} accuracy={accuracy} />
        <ResultsNotice videos={data.needsResults} onLog={onLog} onShowVideos={onShowVideos} />
      </div>

      <ChartCard
        title="Virality score over time"
        subtitle={
          fewVideos
            ? `Trends appear after ${MIN_FOR_TRENDS} videos. You have ${data.scoreSeries.length} in this range.`
            : `Each dot is one video. The line is your average over the last 5.`
        }
        legend={
          <>
            <LegendKey color={CHART.series1} shape="dot" label="Video score" />
            <LegendKey color={CHART.series2} label="5-video average" />
          </>
        }
      >
        <div
          className="h-64"
          role="img"
          aria-label={`Score trend for ${scorePoints.length} videos. Average ${kpis.avgScore ?? 'not available'}${kpis.scoreDelta != null ? `, ${kpis.scoreDelta >= 0 ? 'up' : 'down'} ${Math.abs(kpis.scoreDelta)} from the period before` : ''}.`}
        >
          {scorePoints.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-fg-muted">No analyses in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={scorePoints} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="i" type="number" domain={[-0.5, scorePoints.length - 0.5]} ticks={scorePoints.map((p) => p.i)} tickFormatter={(i: number) => scorePoints[i]?.label ?? ''} {...AXIS_PROPS} interval="preserveStartEnd" minTickGap={24} />
                <YAxis domain={[0, 100]} ticks={[0, 20, 40, 70, 100]} {...AXIS_PROPS} width={68}
                  tickFormatter={(v: number) => v === 40 || v === 70 ? `${scoreWord(v)} ${v}` : String(v)} />
                <Tooltip
                  cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
                  content={({ active, payload }) => {
                    const p = active ? payload?.[0]?.payload : null;
                    return p ? (
                      <TooltipBox
                        title={`${p.title} · ${formatChartDate(p.date)}`}
                        rows={[
                          { label: 'score', value: `${p.score} ${scoreWord(Math.round(p.score))}`, color: CHART.series1 },
                          { label: '5-video average', value: String(p.rollingAvg ?? '–'), color: CHART.series2 },
                        ]}
                      />
                    ) : null;
                  }}
                />
                <Line dataKey="rollingAvg" stroke={CHART.series2} strokeWidth={2} dot={false} isAnimationActive={false} />
                <Scatter
                  dataKey="score"
                  fill={CHART.series1}
                  stroke={CHART.surface}
                  strokeWidth={2}
                  isAnimationActive={false}
                  cursor="pointer"
                  onClick={(p: { videoId?: string; payload?: { videoId: string } }) => {
                    const id = p?.payload?.videoId ?? p?.videoId;
                    if (id) navigate(`/videos/${id}`);
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>

      <section aria-labelledby="checks-title">
        <h2 id="checks-title" className="mb-3">
          What's improving
        </h2>
        <div className="app-panel grid grid-cols-2 md:grid-cols-4">
          {data.checkTrends.map((t) => {
            const series = data.checkSeries.map((w) => ({ week: w.week, v: w[t.check] })).filter((w) => w.v != null);
            return (
              <div key={t.check} className="min-w-0 border-line p-4 even:border-l max-md:nth-[n+3]:border-t md:not-first:border-l">
                <p className="app-label">{CHECK_LABELS[t.check]}</p>
                <p className="tabular mt-1 flex flex-wrap items-baseline gap-x-2 text-xl font-semibold text-fg">
                  <AverageScore score={t.average} />
                  <Delta value={t.delta} />
                </p>
                <div className="mt-2 h-10" role="img" aria-label={`${CHECK_LABELS[t.check]} average ${t.average ?? 'not available'} by week`}>
                  {series.length >= 2 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={series} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                        <YAxis hide domain={[0, 100]} />
                        <Line dataKey="v" stroke={CHART.series1} strokeWidth={2} dot={false} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-xs text-fg-subtle">Needs 2+ weeks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Predicted vs real views"
          subtitle={
            accuracy.total
              ? `${accuracy.beat} beat, ${accuracy.within} within, ${accuracy.under} under the predicted range.`
              : 'Log real views to see how your videos did against their prediction.'
          }
        >
          {predictionRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-fg-muted">No results logged in this range yet.</p>
          ) : (
            <ul className="space-y-3" aria-label="Predicted range and real views per video, log scale">
              {[...predictionRows].reverse().map((r) => {
                const left = r.low != null ? logPos(r.low) : null;
                const right = r.high != null ? logPos(r.high) : null;
                return (
                  <li key={r.videoId} className="border-line not-first:border-t not-first:pt-3">
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <button type="button" onClick={() => navigate(`/videos/${r.videoId}`)} className="app-focus min-w-0 truncate rounded text-left text-fg hover:underline">
                        {title(r.title)}
                      </button>
                      {r.outcome && <span className="app-label shrink-0">{OUTCOME_META[r.outcome].label}</span>}
                    </div>
                    <p className="tabular mt-1 text-xs text-fg-muted">
                      <span className="font-semibold text-fg">{formatCompact(r.actual)}</span> real · {formatCompact(r.low)}–{formatCompact(r.high)} predicted
                    </p>
                    <div className="relative my-2 h-1.5 bg-line" aria-hidden="true">
                      {left != null && right != null && (
                        <div className="absolute inset-y-0 bg-fg-muted" style={{ left: `${left}%`, width: `${Math.max(1.5, right - left)}%` }} />
                      )}
                      <span
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm leading-none text-accent"
                        style={{ left: `${logPos(Math.max(1, r.actual))}%` }}
                      >
                        {OUTCOME_GLYPH[r.outcome ?? 'within']}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ChartCard>

        <ChartCard
          title="Real views per post"
          subtitle={viewBars.length ? 'Tap a bar to see how that post grew.' : 'Log real views to chart them.'}
          actions={
            viewBars.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-fg-muted">
                <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} className="app-focus h-4 w-4 accent-[var(--app-accent)]" />
                Log scale
              </label>
            )
          }
        >
          {viewBars.length === 0 ? (
            <p className="py-8 text-center text-sm text-fg-muted">No results logged in this range yet.</p>
          ) : (
            <>
              <div className="h-56" role="img" aria-label={`Real views for ${viewBars.length} posts, highest ${formatNumber(Math.max(...viewBars.map((b) => b.views)))}.`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={viewBars} margin={{ top: 16, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
                    <CartesianGrid {...GRID_PROPS} />
                    <XAxis dataKey="label" {...AXIS_PROPS} minTickGap={16} />
                    <YAxis
                      {...AXIS_PROPS}
                      width={48}
                      scale={logScale ? 'log' : 'auto'}
                      domain={logScale ? [1, 'auto'] : [0, 'auto']}
                      allowDataOverflow={logScale}
                      tickFormatter={formatCompact}
                    />
                    <Tooltip
                      cursor={{ fill: CHART.grid }}
                      content={({ active, payload }) => {
                        const b = active ? payload?.[0]?.payload : null;
                        return b ? (
                          <TooltipBox
                            title={`${b.title} · ${formatChartDate(b.date)}`}
                            rows={[
                              { label: 'views', value: formatNumber(b.views), color: CHART.series1 },
                              { label: 'score', value: b.score == null ? '–' : `${b.score} ${scoreWord(Math.round(b.score))}` },
                            ]}
                          />
                        ) : null;
                      }}
                    />
                    <Bar
                      dataKey={logScale ? 'plotViews' : 'views'}
                      maxBarSize={36}
                      isAnimationActive={false}
                      cursor="pointer"
                      onClick={(b: { videoId?: string; payload?: { videoId: string } }) => setSelectedPost(b?.payload?.videoId ?? b?.videoId ?? null)}
                    >
                      {viewBars.map((b) => (
                        <Cell key={b.videoId} fill={CHART.series1} fillOpacity={selectedPost && selectedPost !== b.videoId ? 0.4 : 1} />
                      ))}
                      {viewBars.length <= 4 && (
                        <LabelList dataKey="views" position="top" fill={CHART.muted} fontSize={12} formatter={(v) => formatCompact(Number(v))} />
                      )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {selected && (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-xs text-fg-muted">
                    <span className="font-medium text-fg">{selected.title}</span> · {selected.snapshots.length} count{selected.snapshots.length === 1 ? '' : 's'}
                  </p>
                  {selected.snapshots.length >= 2 ? (
                    <div className="mt-2 h-28" role="img" aria-label={`Growth from ${formatNumber(selected.snapshots[0].views)} to ${formatNumber(selected.views)} views`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={selected.snapshots.map((s) => ({ ...s, label: s.hoursSincePost != null ? (s.hoursSincePost < 48 ? `${Math.round(s.hoursSincePost)}h` : `d${Math.round(s.hoursSincePost / 24)}`) : formatShortDate(s.capturedAt) }))} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid {...GRID_PROPS} />
                          <XAxis dataKey="label" {...AXIS_PROPS} />
                          <YAxis {...AXIS_PROPS} width={48} tickFormatter={formatCompact} />
                          <Tooltip
                            cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
                            content={({ active, payload }) => {
                              const s = active ? payload?.[0]?.payload : null;
                              return s ? <TooltipBox title={s.label} rows={[{ label: 'views', value: formatNumber(s.views), color: CHART.series1 }]} /> : null;
                            }}
                          />
                          <Line dataKey="views" stroke={CHART.series1} strokeWidth={2} dot={{ r: 4, fill: CHART.series1, stroke: CHART.surface, strokeWidth: 2 }} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-fg-muted">
                      Log this post again in a few days to see its growth curve.{' '}
                      <button type="button" onClick={() => onLog(selected.videoId, selected.title)} className="app-focus rounded font-medium text-fg underline underline-offset-2">
                        Log a count
                      </button>
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </ChartCard>
      </div>

      <section aria-labelledby="insights-title">
        <h2 id="insights-title">
          What drives your views
        </h2>
        <div className="app-panel mt-3 grid md:grid-cols-2">
          <div className="min-w-0 p-4">
            <p className="app-label">Scores that matched real views</p>
            {data.drivers?.length ? (
              <ul className="mt-2 space-y-2 text-sm">
                {data.drivers.slice(0, 3).map((d) => (
                  <li key={d.metric} className="flex gap-2">
                    <span className="tabular w-12 shrink-0 font-semibold text-fg">{d.rho > 0 ? '+' : ''}{d.rho.toFixed(2)}</span>
                    <span className="text-fg-muted">{describeDriver(d.metric, d.rho)}</span>
                  </li>
                ))}
                <li className="text-xs text-fg-subtle">Rank correlation across {data.drivers[0].n} videos with real views. +1 means they always moved together.</li>
              </ul>
            ) : (
              <p className="mt-2 text-sm text-fg-muted">Log real views for 5 videos to see which scores actually move your views. You have {data.totals.withResults}.</p>
            )}
          </div>
          <div className="min-w-0 border-line p-4 max-md:border-t md:border-l">
            <p className="app-label">When your posts did best</p>
            {data.postingWindows ? (
              <>
                <p className="mt-2 text-sm text-fg-muted">
                  {data.postingWindows.bestDay ? (
                    <>
                      <span className="font-semibold text-fg">{data.postingWindows.bestDay.label}</span> (median {formatCompact(data.postingWindows.bestDay.medianViews)} views)
                    </>
                  ) : (
                    'No clear best day yet'
                  )}
                  {data.postingWindows.bestBlock && (
                    <>
                      , around{' '}
                      <span className="font-semibold text-fg">
                        {data.postingWindows.bestBlock.startHour}:00–{data.postingWindows.bestBlock.startHour + 3}:00
                      </span>{' '}
                      your time
                    </>
                  )}
                  . Based on {data.postingWindows.posts} posts.
                </p>
                <div className="mt-2 h-24" role="img" aria-label="Median views by weekday">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.postingWindows.days} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap={2}>
                      <CartesianGrid {...GRID_PROPS} />
                      <XAxis dataKey="label" {...AXIS_PROPS} tickFormatter={(l: string) => l.slice(0, 3)} />
                      <YAxis {...AXIS_PROPS} width={48} tickFormatter={formatCompact} />
                      <Tooltip
                        cursor={{ fill: CHART.grid }}
                        content={({ active, payload }) => {
                          const d = active ? payload?.[0]?.payload : null;
                          return d ? <TooltipBox title={d.label} rows={[{ label: 'median views', value: formatNumber(d.medianViews), color: CHART.series1 }, { label: 'posts', value: String(d.posts) }]} /> : null;
                        }}
                      />
                      <Bar dataKey="medianViews" fill={CHART.series1} maxBarSize={28} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-fg-muted">Add the post date and views for 6 posts to find your best days and times.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
