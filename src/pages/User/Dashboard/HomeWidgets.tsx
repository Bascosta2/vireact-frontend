import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pin } from 'lucide-react';
import { getStrategy, type StrategySlot } from '@/api/analytics';
import type { Video } from '@/api/video';
import { InfoTip } from '@/components/app/InfoTip';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { StatusPill } from '@/components/app/StatusPill';
import { VideoThumb } from '@/components/app/VideoThumb';
import { useRecentItems } from '@/lib/recent-items';
import { formatAppDate, videoName } from '@/lib/video-file';
import { statusKind } from '@/lib/video-status';
import { track } from '@/lib/analytics';
import { PLATFORM_LABELS, WEEKDAYS } from '@/pages/User/Analytics/labels';
import { workflowSpotlight, type WorkflowData } from './workflow-steps';

// Library still uses this name until its list layout moves to the shared component.
export { ScoreLabel as ScoreBadge };

export function NextStepCard({ data, inProgress }: { data: WorkflowData; inProgress: Video[] }) {
  const waiting = data.overview?.needsResults ?? [];
  const spotlight = workflowSpotlight(data);
  const notice = waiting.length
    ? {
        title: `${waiting.length} ${waiting.length === 1 ? 'video is' : 'videos are'} waiting for real views.`,
        cta: { label: 'Log views', to: `/analytics?tab=videos&log=${waiting[0].videoId}` },
      }
    : spotlight.cta.to === '/editor' ? spotlight : null;
  if (!notice && !inProgress.length) return null;
  return (
    <section aria-label="Next step" className="app-panel">
      {inProgress.map((v) => (
        <Link key={v._id} to="/videos" className="app-row flex items-center gap-3 px-3 py-2">
          <StatusPill kind={statusKind(v.analysisStatus, v.uploadStatus)} className="[&_svg]:animate-none" />
          <span className="min-w-0 flex-1 truncate" title={videoName(v)}>{videoName(v)}</span>
          <span className="hidden text-xs text-fg-muted sm:inline">Usually 2 to 5 minutes</span>
        </Link>
      ))}
      {notice && (
        <div className="app-row flex items-center justify-between gap-3 px-3 py-1.5">
          <p>{notice.title}</p>
          <Link
            to={notice.cta.to}
            className="app-quiet inline-flex shrink-0 items-center px-3 py-1 font-medium"
            onClick={() => track('cta_clicked', { location: 'home_next_step' })}
          >
            {notice.cta.label}
          </Link>
        </div>
      )}
    </section>
  );
}

/** Keep the three newest results and fold in recently opened reports, without duplicates or deleted videos. */
export function RecentWidget({ analyzed, hasInProgress }: { analyzed: Video[]; hasInProgress: boolean }) {
  const opened = useRecentItems().slice(0, 4);
  const rows = new Set(analyzed.slice(0, 3));
  const pinned = new Set<string>();
  for (const item of opened) {
    const video = analyzed.find((v) => item.href === `/videos/${v._id}`);
    if (!video) continue;
    rows.add(video);
    if (item.pinned) pinned.add(video._id);
  }

  return (
    <section aria-labelledby="home-recent">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="home-recent" className="app-section-title">Recent results</h2>
        <Link to="/videos" className="text-sm text-fg-muted hover:text-fg">View all</Link>
      </div>
      <div className="app-panel">
        {rows.size === 0 && (
          <p className="p-4 text-fg-muted">
            {hasInProgress ? 'Your first result is on its way. It usually takes 2 to 5 minutes.' : (
              <>No results yet. <Link to="/new" className="text-fg underline underline-offset-2">Analyze a video</Link></>
            )}
          </p>
        )}
        {Array.from(rows, (v) => (
          <Link
            key={v._id}
            to={`/videos/${v._id}`}
            className="app-row grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-1.5 sm:grid-cols-[30px_minmax(0,1fr)_110px_112px]"
          >
            <VideoThumb video={v} className="row-span-2 size-[30px] rounded-md sm:row-span-1" />
            <span className="flex min-w-0 items-center gap-1.5">
              {pinned.has(v._id) && <Pin className="text-fg-muted" aria-label="Pinned" />}
              <span className="truncate font-medium" title={videoName(v)}>{videoName(v)}</span>
            </span>
            <time dateTime={v.createdAt} className="app-label col-start-2 sm:col-auto">{formatAppDate(v.createdAt)}</time>
            <span className="col-start-3 row-span-2 row-start-1 text-right sm:col-auto sm:row-auto">
              {typeof v.viralityScore === 'number' ? <ScoreLabel score={v.viralityScore} /> : '–'}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The next planned post from the 2-week plan, or how to get one. */
export function PlanWidget() {
  const [state, setState] = useState<{ slot: StrategySlot | null; locked: boolean } | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    getStrategy()
      .then((s) => {
        if (cancelled) return;
        const today = todayLocal();
        const slot = s.usage.locked ? null : (s.strategy?.schedule?.slots.find((x) => x.status === 'planned' && x.date >= today) ?? null);
        setState({ slot, locked: Boolean(s.usage.locked) });
      })
      .catch(() => !cancelled && setState(null));
    return () => {
      cancelled = true;
    };
  }, []);

  const slot = state?.slot;
  const date = slot ? new Date(`${slot.date}T12:00:00`) : null;
  return (
    <section aria-labelledby="home-plan">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="home-plan" className="app-section-title flex items-center gap-1">
          Posting plan
          <InfoTip term="postingPlan" label="the posting plan" />
        </h2>
        <Link to="/analytics?tab=strategy" className="text-sm text-fg-muted hover:text-fg">Open plan</Link>
      </div>
      <div className="app-panel">
        {state === undefined ? (
          <p role="status" className="p-3 text-fg-muted">Loading your posting plan…</p>
        ) : state === null ? (
          <p role="alert" className="p-3 text-fg-muted">We couldn’t load your posting plan.</p>
        ) : slot && date ? (
          <Link to="/analytics?tab=strategy" className="app-row flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-3">
            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{slot.title}</span>
            <span className="app-label tabular">
              {WEEKDAYS[date.getDay()]}, {formatAppDate(date)} · {slot.timeLocal} · {PLATFORM_LABELS[slot.platform] ?? slot.platform}
            </span>
          </Link>
        ) : (
          <p className="p-3 text-fg-muted">
            {state.locked ? 'Posting plans come with Pro.' : 'No post planned yet.'}{' '}
            <Link to="/analytics?tab=strategy" className="font-medium text-fg underline underline-offset-2">
              {state.locked ? 'See the plan' : 'Get a 2-week plan of what to post'}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
