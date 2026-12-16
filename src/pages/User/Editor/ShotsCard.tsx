import { useState } from 'react';
import { Check, Clapperboard, Loader2, Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/app/Button';
import { cn } from '@/lib/utils';
import { track } from '@/lib/analytics';
import { apiErrorMessage } from '@/api/analytics';
import { approveShot, makeShots, planShots, redoShotStill, removeShot, type EditProjectDetail, type Edits, type ShotItem, type ShotStatus } from '@/api/editor';
import { Toggle } from './ReviewPanel';

/**
 * AI shots on the project page: short generated shots that cut away from the creator on the moments
 * they describe. Claude picks the moments and draws a picture for each in the edit's style; the creator
 * approves, redoes, describes or removes each picture, then presses Make to animate the approved ones
 * (one shot each from their allowance, refunded when a clip fails). The preview shows pictures right
 * away; only made shots go into the export.
 */

const STATUS_LABEL: Record<ShotStatus, string> = {
  planned: 'Waiting for a picture',
  still_pending: 'Drawing the picture…',
  still_ready: 'Picture ready',
  approved: 'Approved',
  video_pending: 'Animating…',
  ready: 'Made',
  failed: 'Did not work',
  removed: 'Removed',
};

const STATUS_TONE: Partial<Record<ShotStatus, string>> = {
  approved: 'text-accent',
  ready: 'text-success',
  failed: 'text-danger',
  video_pending: 'text-accent',
};

export const shotsBusy = (project: EditProjectDetail | null) =>
  Boolean(project?.shots && (project.shots.planState === 'planning' || project.shots.items.some((s) => s.status === 'still_pending' || s.status === 'video_pending')));

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Picture({ shot }: { shot: ShotItem }) {
  const latest = shot.stills.at(-1)?.url ?? null;
  const picture = shot.stillUrl ?? latest;
  return (
    <div className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
      {shot.videoUrl ? (
        <video src={shot.videoUrl} muted loop autoPlay playsInline className="h-full w-full object-cover" aria-label="Made shot" />
      ) : picture ? (
        <img src={picture} alt={shot.slot.subject || 'Shot picture'} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-fg-subtle">
          {shot.status === 'still_pending' ? <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" /> : <Clapperboard className="h-5 w-5" aria-hidden="true" />}
        </div>
      )}
      {(shot.status === 'still_pending' || shot.status === 'video_pending') && picture && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <Loader2 className="h-5 w-5 text-white motion-safe:animate-spin" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

function ShotRow({ projectId, shot, onChanged, onError }: { projectId: string; shot: ShotItem; onChanged: () => void; onError: (m: string | null) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [describing, setDescribing] = useState(false);
  const [note, setNote] = useState(shot.slot.shot ?? '');

  const run = async (what: string, fn: () => Promise<unknown>) => {
    setBusy(what);
    onError(null);
    try {
      await fn();
      track('shot_action', { project_id: projectId, action: what });
      onChanged();
    } catch (err) {
      onError(apiErrorMessage(err, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const locked = shot.status === 'video_pending' || shot.status === 'ready';
  const canPicture = !locked && shot.status !== 'still_pending';
  const hasPicture = shot.stills.length > 0;

  return (
    <li className="flex gap-3 rounded-xl border border-line bg-surface-2 p-3">
      <Picture shot={shot} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className={cn('text-xs font-medium', STATUS_TONE[shot.status] ?? 'text-fg-muted')}>{STATUS_LABEL[shot.status]}</span>
          <span className="tabular text-xs text-fg-subtle">{mmss(shot.slot.sourceStart)}</span>
        </div>
        {shot.slot.beat && <p className="mt-1 line-clamp-2 text-sm italic text-fg">&ldquo;{shot.slot.beat}&rdquo;</p>}
        {(shot.slot.shot || shot.slot.subject) && <p className="mt-1 line-clamp-2 text-xs text-fg-muted">Shows: {shot.slot.shot || shot.slot.subject}</p>}
        {shot.status === 'video_pending' && <p className="mt-1 text-xs text-fg-muted">Usually 1 to 3 minutes. You can leave this page.</p>}
        {shot.error && <p className="mt-1 text-xs text-warning">{shot.error}</p>}

        {shot.stills.length > 1 && !locked && (
          <div className="mt-2 flex gap-1.5" role="group" aria-label="Pick a picture">
            {shot.stills.map((s) => (
              <button
                key={s.index}
                type="button"
                onClick={() => void run('approve', () => approveShot(projectId, shot.id, s.index))}
                className={cn('app-focus h-12 w-7 overflow-hidden rounded border', shot.approvedStill === s.index ? 'border-accent ring-1 ring-accent' : 'border-line opacity-80 hover:opacity-100')}
                aria-label={`Use picture ${s.index + 1}`}
                aria-pressed={shot.approvedStill === s.index}
              >
                <img src={s.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {describing ? (
          <div className="mt-2 space-y-2">
            <label className="sr-only" htmlFor={`shot-note-${shot.id}`}>Describe what this shot should show</label>
            <textarea
              id={`shot-note-${shot.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 300))}
              rows={2}
              className="app-focus w-full rounded-lg border border-control bg-surface px-2 py-1.5 text-sm text-fg"
              placeholder="An old laptop on a small wooden desk at night"
            />
            <div className="flex gap-2">
              <Button size="sm" disabled={busy != null || note.trim().length < 3} onClick={() => void run('describe', () => redoShotStill(projectId, shot.id, note.trim())).then(() => setDescribing(false))}>
                {busy === 'describe' && <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />}
                Make this picture
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDescribing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {shot.status === 'still_ready' && (
              <Button size="sm" disabled={busy != null} onClick={() => void run('approve', () => approveShot(projectId, shot.id))}>
                {busy === 'approve' ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                Approve
              </Button>
            )}
            {canPicture && (shot.redosLeft > 0 || !hasPicture) && (
              <Button size="sm" variant="secondary" disabled={busy != null} onClick={() => void run('redo', () => redoShotStill(projectId, shot.id))} title={hasPicture ? `${shot.redosLeft} new pictures left for this shot` : undefined}>
                {busy === 'redo' ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                {hasPicture ? 'New picture' : shot.status === 'failed' ? 'Try again' : 'Make picture'}
              </Button>
            )}
            {canPicture && shot.redosLeft > 0 && (
              <Button size="sm" variant="ghost" disabled={busy != null} onClick={() => setDescribing(true)}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Describe
              </Button>
            )}
            {shot.status !== 'video_pending' && (
              <Button size="sm" variant="ghost" disabled={busy != null} onClick={() => void run('remove', () => removeShot(projectId, shot.id))}>
                {busy === 'remove' ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                Remove
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function ShotsCard({ project, edits, onEdit, onChanged }: { project: EditProjectDetail; edits: Edits; onEdit: (patch: Edits) => void; onChanged: () => void }) {
  const view = project.shots;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'make' | 'plan' | null>(null);
  if (!view) return null;

  const approved = view.items.filter((s) => s.status === 'approved');
  const made = view.items.filter((s) => s.status === 'ready').length;
  const canAfford = approved.length <= view.balance.available;
  const planning = view.planState === 'planning';

  const act = async (what: 'make' | 'plan', fn: () => Promise<unknown>) => {
    setBusy(what);
    setError(null);
    try {
      await fn();
      track(what === 'make' ? 'shots_make_clicked' : 'shots_replan_clicked', { project_id: project.id, shots: approved.length });
      onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-xl border border-line bg-surface p-4" aria-labelledby="shots-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="shots-title" className="flex items-center gap-1.5 text-base font-semibold text-fg">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
          AI shots
          <span className="rounded-full border border-line px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-fg-subtle">Beta</span>
        </h2>
        <span className="tabular text-xs text-fg-muted">
          {view.balance.available} {view.balance.available === 1 ? 'shot' : 'shots'} left
        </span>
      </div>
      <p className="mt-1 text-sm text-fg-muted">Short generated shots that cut away from you on the moments you talk about, in this edit&rsquo;s style. Approve a picture, then make it into a moving shot.</p>

      {planning ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-fg-muted" aria-live="polite">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          Finding the moments worth showing…
        </p>
      ) : view.planState === 'failed' ? (
        <p className="mt-4 text-sm text-danger">{view.planError ?? 'Could not find moments for shots.'}</p>
      ) : view.items.length === 0 && view.planState === 'done' ? (
        <p className="mt-4 text-sm text-fg-muted">Nothing in this video needs a shot: you carry it on your own. You can ask for new moments below.</p>
      ) : null}

      {view.items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {view.items.map((s) => (
            <ShotRow key={s.id} projectId={project.id} shot={s} onChanged={onChanged} onError={setError} />
          ))}
        </ul>
      )}

      {view.items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-fg-muted">
            {approved.length > 0
              ? `Uses ${approved.length} ${approved.length === 1 ? 'shot' : 'shots'} · You have ${view.balance.available} left`
              : made > 0
                ? `${made} made. Pictures show in the preview; only made shots are in the export.`
                : 'Approve the pictures you like, then make them.'}
          </p>
          <Button size="sm" disabled={busy != null || approved.length === 0 || !canAfford} onClick={() => void act('make', () => makeShots(project.id))}>
            {busy === 'make' ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />}
            {approved.length > 1 ? `Make ${approved.length} shots` : 'Make shot'}
          </Button>
        </div>
      )}
      {!canAfford && <p className="mt-2 text-xs text-warning">You have {view.balance.available} shots left this period. Remove some approvals to make the rest.</p>}

      <div className="mt-3 border-t border-line pt-2">
        {(view.items.length > 0 || made > 0) && <Toggle checked={!edits.shotsOff} onChange={(v) => onEdit({ shotsOff: !v })} label="Show AI shots in this edit" />}
        {!planning && !view.items.some((s) => s.status === 'video_pending' || s.status === 'ready') && (
          <Button size="sm" variant="ghost" className="mt-1" disabled={busy != null} onClick={() => void act('plan', () => planShots(project.id))}>
            {busy === 'plan' ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            Find new moments
          </Button>
        )}
      </div>
      {made > 0 && <p className="mt-2 text-xs text-fg-subtle">TikTok, YouTube and Instagram ask you to label videos with AI-generated content when you post them.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
