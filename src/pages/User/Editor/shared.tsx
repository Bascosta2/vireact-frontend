import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Loader2, Lock } from 'lucide-react';
import { ButtonLink } from '@/components/app/Button';
import { Skeleton } from '@/components/app/Skeleton';
import { track } from '@/lib/analytics';
import { formatAppDate, formatDuration } from '@/lib/video-file';
import { IN_PROGRESS, type EditorUsage, type EditProjectSummary } from '@/api/editor';
import { isFreePlan, resetDate } from './usage';
import { projectTitle } from './projectTitle';

/** Pieces shared by the Editor and the Skills Editor. */

export const ACCEPT = '.mp4,.mov,.webm,.mkv,.m4v';
export const TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska', 'video/x-m4v']);

export function EditAllowance({ usage }: { usage: EditorUsage }) {
  const text = isFreePlan(usage)
    ? usage.canStart
      ? 'One AI edit per month on the free plan'
      : `Free AI edit used · next on ${resetDate(usage)}`
    : `${usage.remaining} of ${usage.limit} AI edits left this period`;
  return <span className="tabular text-sm text-fg-muted">{text}</span>;
}

export function LockedCard({ usage }: { usage: EditorUsage }) {
  return (
    <div className="app-panel flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="max-w-prose">
        <h2 className="flex items-center gap-2"><Lock aria-hidden="true" />You&rsquo;ve used this month&rsquo;s free AI edit</h2>
        <p className="mt-1 text-sm text-fg-muted">
          Your next free edit unlocks on {resetDate(usage)}. Premium and Pro include more AI edits every month: cuts, captions, zooms, a reworked hook, music and sound effects.
        </p>
      </div>
      <ButtonLink to="/subscription-plans" onClick={() => track('editor_upgrade_clicked', { from: 'editor_home' })}>
        See plans
      </ButtonLink>
    </div>
  );
}

export function UploadProgress({ name, pct }: { name: string; pct: number }) {
  const [createdAt] = useState(() => new Date().toISOString());
  return (
    <div className="app-panel p-4" aria-live="polite">
      <p className="truncate text-sm font-medium text-fg">Uploading {projectTitle({ title: name, createdAt })}</p>
      <div className="mt-3 h-1 overflow-hidden bg-surface-raised" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
        <div className="h-full bg-fg-muted" style={{ width: `${pct}%` }} />
      </div>
      <p className="tabular mt-2 text-xs text-fg-muted">{pct}%. Keep this tab open until the upload finishes.</p>
    </div>
  );
}

function ProjectRow({ p, base }: { p: EditProjectSummary; base: string }) {
  const working = IN_PROGRESS.includes(p.status);
  const story = p.kind === 'storyboard';
  // A story has no upload to show: its style's cover stands in.
  const thumb = p.thumbnailUrl ?? (story && p.skill ? `/skill-covers/${p.skill}.jpg` : null);
  const [failedThumb, setFailedThumb] = useState<string | null>(null);
  const title = projectTitle(p);
  return (
    <li className="app-row">
      <Link to={`${base}/${p.id}`} className="app-focus grid min-h-11 grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-1 sm:grid-cols-[30px_minmax(0,1fr)_auto_112px]">
        <span className="row-span-2 grid size-[30px] place-items-center overflow-hidden rounded-sm bg-surface-raised text-fg-muted sm:row-span-1">
          {thumb && failedThumb !== thumb ? (
            <img src={thumb} alt="" loading="lazy" onError={() => setFailedThumb(thumb)} className="size-full object-cover" />
          ) : <Film aria-hidden="true" />}
        </span>
        <span className="truncate font-medium text-fg" title={title}>{title}</span>
        <span className="row-span-2 flex max-w-36 flex-wrap items-center justify-end gap-1 text-right text-xs text-fg-muted sm:row-span-1 sm:max-w-none sm:gap-3">
          {working ? (
            <span className="inline-flex items-center gap-1">
              <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />
              {p.stage === 'uploading' ? 'Waiting for upload' : `${p.stage[0]?.toUpperCase()}${p.stage.slice(1)}`}
            </span>
          ) : p.status === 'failed' ? (
            <span className="text-danger">Didn&rsquo;t finish</span>
          ) : p.status === 'choosing' ? (
            <span className="font-medium text-fg">Pick your storyboard</span>
          ) : story ? (
            <span className="tabular">Animated story · {formatDuration(p.editedDurationSec)}</span>
          ) : (
            <span className="tabular">
              {formatDuration(p.durationSec)} → {formatDuration(p.editedDurationSec)}
            </span>
          )}
          {p.hasRender && <span className="app-badge bg-surface-raised text-fg">Exported</span>}
        </span>
        <time dateTime={p.createdAt} className="text-xs text-fg-muted sm:text-right">{formatAppDate(p.createdAt)}</time>
      </Link>
    </li>
  );
}

export function ProjectList({ projects, base, empty }: { projects: EditProjectSummary[] | null; base: '/editor' | '/skills'; empty: string }) {
  if (!projects) return <Skeleton className="h-33" />;
  if (!projects.length) return <p className="app-panel p-4 text-sm text-fg-muted">{empty}</p>;
  return (
    <ul className="app-panel">
      {projects.map((p) => <ProjectRow key={p.id} p={p} base={base} />)}
    </ul>
  );
}

