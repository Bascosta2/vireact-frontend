import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardPen, Film, Plus } from 'lucide-react';
import { getAnalyticsVideos, apiErrorMessage, type AnalyticsVideoRow } from '@/api/analytics';
import { Select } from '@/components/app/Select';
import { Skeleton } from '@/components/app/Skeleton';
import { EmptyState } from '@/components/app/EmptyState';
import { Button, ButtonLink } from '@/components/app/Button';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { formatCompact } from '@/components/charts/chart-theme';
import { displayVideoTitle, formatAppDate } from '@/lib/video-file';
import { cn } from '@/lib/utils';
import { OUTCOME_GLYPH, OUTCOME_META, PLATFORM_LABELS } from './labels';
import type { OpenLog } from './index';

const FILTERS = [
  { value: 'all', label: 'All videos' },
  { value: 'needs', label: 'Needs results' },
  { value: 'logged', label: 'Results logged' },
];

function OutcomeBadge({ row }: { row: AnalyticsVideoRow }) {
  if (!row.outcome) return <span className="text-xs text-fg-subtle">–</span>;
  const meta = OUTCOME_META[row.outcome];
  return (
    <span className={cn('app-badge whitespace-nowrap bg-surface-raised', meta.badge)}>
      <span aria-hidden="true">{OUTCOME_GLYPH[row.outcome]}</span>
      {meta.label}
    </span>
  );
}

function Thumb({ row }: { row: AnalyticsVideoRow }) {
  return row.thumbnailUrl ? (
    <img src={row.thumbnailUrl} alt="" loading="lazy" className="h-10 w-7 shrink-0 rounded bg-canvas object-cover" />
  ) : (
    <span className="flex h-10 w-7 shrink-0 items-center justify-center rounded bg-canvas text-fg-subtle">
      <Film className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

const predicted = (r: AnalyticsVideoRow) => (r.predicted.low != null ? `${formatCompact(r.predicted.low)}–${formatCompact(r.predicted.high)}` : '–');

export default function VideosTab({ onLog, dataVersion }: { onLog: OpenLog; dataVersion: number }) {
  const [rows, setRows] = useState<AnalyticsVideoRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setError(null);
    getAnalyticsVideos()
      .then((r) => id === request.current && setRows(r))
      .catch((err) => id === request.current && setError(apiErrorMessage(err, 'Could not load your videos. Try again.')));
  }, [dataVersion]);

  const visible = useMemo(
    () => (rows ?? []).filter((r) => (filter === 'needs' ? r.latestViews == null : filter === 'logged' ? r.latestViews != null : true)),
    [rows, filter]
  );

  if (!rows && !error) {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    );
  }
  if (!rows) {
    return (
      <p role="alert" className="app-panel p-4 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardPen className="h-10 w-10" aria-hidden="true" />}
        title="No analyzed videos yet"
        body="Once a video is analyzed, it shows up here so you can log its real views after you post it."
        action={
          <ButtonLink to="/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New analysis
          </ButtonLink>
        }
      />
    );
  }

  const needs = rows.filter((r) => r.latestViews == null).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select id="analytics-video-filter" label="Show" value={filter} options={FILTERS} onChange={setFilter} className="w-44 flex-none" />
        <p className="app-label tabular">
          {rows.length - needs} of {rows.length} results logged
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="app-panel p-6 text-center text-sm text-fg-muted">Nothing matches this filter.</p>
      ) : (
        <>
          {/* Desktop: table */}
          <div className="app-panel hidden overflow-x-auto lg:block">
            <table className="app-table text-left text-sm whitespace-nowrap">
              <caption className="sr-only">Your analyzed videos with predicted and real views</caption>
              <thead>
                <tr>
                  <th scope="col">Video</th>
                  <th scope="col">Score</th>
                  <th scope="col">Predicted</th>
                  <th scope="col">Posted</th>
                  <th scope="col">Real views</th>
                  <th scope="col">Result</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.videoId} className="app-row">
                    <td className="w-full min-w-56 max-w-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <Thumb row={r} />
                        <div className="min-w-0">
                          <Link to={`/videos/${r.videoId}`} className="app-focus block truncate rounded font-medium text-fg hover:underline" title={displayVideoTitle(r.title, r.createdAt)}>
                            {displayVideoTitle(r.title, r.createdAt)}
                          </Link>
                          <p className="text-xs text-fg-muted">Analyzed {formatAppDate(r.createdAt)}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <ScoreLabel score={r.score} />
                    </td>
                    <td className="text-fg-muted">{predicted(r)}</td>
                    <td className="text-fg-muted">
                      {r.postedAt ? formatAppDate(r.postedAt) : '–'}
                      {r.platform && <span className="block text-xs text-fg-subtle">{PLATFORM_LABELS[r.platform] ?? r.platform}</span>}
                    </td>
                    <td>
                      {r.latestViews != null ? (
                        <>
                          <span className="font-semibold text-fg">{formatCompact(r.latestViews)}</span>
                          <span className="block text-xs text-fg-subtle">
                            {r.snapshotCount} count{r.snapshotCount === 1 ? '' : 's'}
                          </span>
                        </>
                      ) : (
                        <span className="text-fg-subtle">Not logged</span>
                      )}
                    </td>
                    <td>
                      <OutcomeBadge row={r} />
                    </td>
                    <td className="text-right">
                      <Button size="sm" variant="secondary" onClick={() => onLog(r.videoId, displayVideoTitle(r.title, r.createdAt))}>
                        {r.latestViews == null ? 'Log results' : 'Update'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Narrow screens: stack the same data inside each row. */}
          <ul className="app-panel lg:hidden">
            {visible.map((r) => (
              <li key={r.videoId} className="app-row p-3">
                <div className="flex items-start gap-3">
                  <Thumb row={r} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/videos/${r.videoId}`} className="app-focus block truncate rounded font-medium text-fg">
                      {displayVideoTitle(r.title, r.createdAt)}
                    </Link>
                    <p className="text-xs text-fg-muted">
                      Analyzed {formatAppDate(r.createdAt)}
                      {r.postedAt && ` · posted ${formatAppDate(r.postedAt)}`}
                      {r.platform && ` · ${PLATFORM_LABELS[r.platform] ?? r.platform}`}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <OutcomeBadge row={r} />
                    </div>
                  </div>
                  <ScoreLabel score={r.score} />
                </div>
                <dl className="tabular mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-fg-subtle">Predicted</dt>
                    <dd className="text-fg-muted">{predicted(r)}</dd>
                  </div>
                  <div>
                    <dt className="text-fg-subtle">Real views</dt>
                    <dd className="font-semibold text-fg">
                      {r.latestViews != null ? `${formatCompact(r.latestViews)} · ${r.snapshotCount} count${r.snapshotCount === 1 ? '' : 's'}` : 'Not logged'}
                    </dd>
                  </div>
                </dl>
                <Button size="sm" fullWidth className="mt-3" variant="secondary" onClick={() => onLog(r.videoId, displayVideoTitle(r.title, r.createdAt))}>
                  {r.latestViews == null ? 'Log results' : 'Update results'}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
