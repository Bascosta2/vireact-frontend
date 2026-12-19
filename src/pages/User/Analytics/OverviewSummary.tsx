import { ChevronDown } from 'lucide-react';
import type { AnalyticsOverview, NeedsResultsItem } from '@/api/analytics';
import { Button } from '@/components/app/Button';
import { MetricCard } from '@/components/app/MetricCard';
import { Popover } from '@/components/app/Popover';
import { formatCompact, formatNumber } from '@/components/charts/chart-theme';
import { displayVideoTitle, scoreTone, scoreWord } from '@/lib/video-file';
import type { OpenLog } from './index';

const scoreColors = { success: 'text-success', warning: 'text-warning', danger: 'text-danger' };

/** Keep fractional averages visible; only the category uses the rounded score. */
export function AverageScore({ score }: { score: number | null }) {
  if (score == null) return '–';
  const rounded = Math.round(score);
  return (
    <span className={scoreColors[scoreTone(rounded)]}>
      {score} <span className="text-xs font-medium tracking-normal">{scoreWord(rounded)}</span>
    </span>
  );
}

export function OverviewSummary({ kpis, accuracy }: Pick<AnalyticsOverview, 'kpis' | 'accuracy'>) {
  return (
    <div className="app-panel grid grid-cols-2 border-line md:grid-cols-5 [&>div]:border-line
      max-md:[&>div:nth-child(even)]:border-l max-md:[&>div:nth-child(n+3)]:border-t
      max-md:[&>div:last-child]:col-span-2 md:[&>div+div]:border-l">
      <MetricCard
        label="Average score"
        value={<AverageScore score={kpis.avgScore} />}
        delta={kpis.scoreDelta}
        caption={
          <>
            {kpis.scoreDelta === 0 && 'No change · '}
            {kpis.prevAvgScore != null ? `vs ${kpis.prevAvgScore} last period` : 'Across this range'}
          </>
        }
      />
      <MetricCard
        label="Videos analyzed"
        value={formatNumber(kpis.videosAnalyzed)}
        caption={kpis.bestScore != null ? `Best score: ${kpis.bestScore}` : undefined}
      />
      <MetricCard
        label="Views logged"
        value={formatCompact(kpis.viewsLogged)}
        caption={`From ${kpis.resultsLogged} post${kpis.resultsLogged === 1 ? '' : 's'}`}
      />
      <MetricCard
        label="Prediction accuracy"
        value={accuracy.withinRate != null ? `${Math.round(accuracy.withinRate * 100)}%` : '–'}
        caption={accuracy.total ? `${accuracy.within} of ${accuracy.total} in range` : 'Log results to measure'}
      />
      <MetricCard
        label="Posts per week"
        value={kpis.postsPerWeek ?? '–'}
        caption={kpis.weeklyStreak ? `${kpis.weeklyStreak}-week analysis streak` : 'Add post dates to track'}
      />
    </div>
  );
}

export function ResultsNotice({ videos, onLog, onShowVideos }: {
  videos: NeedsResultsItem[];
  onLog: OpenLog;
  onShowVideos: () => void;
}) {
  if (!videos.length) return null;
  const log = (v: NeedsResultsItem) => onLog(v.videoId, displayVideoTitle(v.title));
  return (
    <section className="flex items-center justify-between gap-2 border-b border-line py-2" aria-labelledby="needs-results-title">
      <div className="flex items-baseline gap-2">
        <h2 id="needs-results-title" className="text-sm font-medium">Log your real views</h2>
        <span className="app-label">{videos.length}<span className="max-sm:sr-only"> {videos.length === 1 ? 'video' : 'videos'} awaiting results</span></span>
      </div>
      {videos.length === 1 ? (
        <Button size="sm" variant="secondary" title={displayVideoTitle(videos[0].title)} onClick={() => log(videos[0])}>
          Log views
        </Button>
      ) : (
        <Popover
          label="Choose video to log views"
          trigger={() => <>Choose video <ChevronDown aria-hidden="true" /></>}
          buttonClassName="app-quiet inline-flex h-7 items-center gap-1 whitespace-nowrap px-2 text-xs font-medium"
          panelClassName="w-72 max-w-[calc(100vw-2rem)]"
        >
          {(close) => (
            <>
              {videos.slice(0, 3).map((v) => (
                <button key={v.videoId} type="button" className="app-row block w-full truncate px-3 text-left" onClick={() => { close(); log(v); }}>
                  {displayVideoTitle(v.title)}
                </button>
              ))}
              {videos.length > 3 && (
                <button type="button" className="app-row block w-full px-3 text-left text-fg-muted" onClick={() => { close(); onShowVideos(); }}>
                  See all
                </button>
              )}
            </>
          )}
        </Popover>
      )}
    </section>
  );
}
