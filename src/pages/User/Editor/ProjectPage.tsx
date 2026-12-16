import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CalendarClock, Check, Download, Loader2, Trash2, Wand2 } from 'lucide-react';
import { useAccountsAccess } from '@/lib/accounts-access';
import UserPage from '@/components/Layout/UserPage';
import { Button, ButtonLink } from '@/components/app/Button';
import { Skeleton } from '@/components/app/Skeleton';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { apiErrorCode, apiErrorMessage } from '@/api/analytics';
import {
  deleteEditProject,
  getEditorUsage,
  getEditProject,
  getRender,
  regenerateEdit,
  regenerateStoryboardScene,
  saveEdits,
  scoreEdit,
  startRender,
  IN_PROGRESS,
  type EditProjectDetail,
  type Edits,
  type PreviewProps,
  type RenderInfo,
} from '@/api/editor';
import { FootageDisclaimer } from './Disclaimer';
import Preview from './Preview';
import ReviewPanel from './ReviewPanel';
import ShotsCard, { shotsBusy } from './ShotsCard';
import StoryboardChooser from './StoryboardChooser';

const STEPS = ['Uploading', 'Preparing your footage', 'Transcribing every word', 'Studying viral patterns', 'Planning your edit'];
/** Story mode: the storyboards for a typed idea. */
const STORY_STEPS = ['Reading your idea', 'Writing 3 storyboards'];

const stepFor = (stage: string): number => {
  if (stage === 'uploading') return 0;
  if (stage === 'transcribing') return 2;
  if (stage === 'studying viral patterns') return 3;
  if (stage === 'planning your edit') return 4;
  return 1;
};

function ProcessingSteps({ project }: { project: EditProjectDetail }) {
  const story = project.kind === 'storyboard';
  const steps = story ? STORY_STEPS : STEPS;
  const current = story ? (project.stage === 'writing storyboards' ? 1 : 0) : stepFor(project.stage);
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line bg-surface p-6" aria-live="polite">
      <h1 className="text-lg font-semibold text-fg">{story ? 'Writing storyboards for your idea' : `Editing “${project.title}”`}</h1>
      <p className="mt-1 text-sm text-fg-muted">
        {story ? 'This takes about half a minute. You will pick one of three storyboards next.' : 'This takes about a minute or two. You can leave this page; your edit keeps going.'}
      </p>
      <ol className="mt-5 space-y-3">
        {steps.map((label, i) => (
          <li key={label} className="flex items-center gap-3 text-sm">
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                i < current ? 'border-success/40 bg-success/10 text-success' : i === current ? 'border-accent text-accent' : 'border-line text-fg-subtle'
              )}
            >
              {i < current ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i === current ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" /> : i + 1}
            </span>
            <span className={i <= current ? 'text-fg' : 'text-fg-subtle'}>{label}</span>
            {i === current && <span className="sr-only">(in progress)</span>}
          </li>
        ))}
      </ol>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(5, project.progress)}%` }} />
      </div>
      {!story && (
        <div className="mt-5">
          <FootageDisclaimer compact />
        </div>
      )}
    </div>
  );
}

/**
 * Shown above the project page when the storyboard's subjects do not match the style's painted
 * mascot (e.g. a blue-whale story on Paper Cut, whose Scene draws a fixed jellyfish). The painted
 * scene starts off so the viewer is not watching an unrelated creature while hearing the story; the
 * atmosphere (gradients, particles, light) still plays. The creator can turn the painted scene back
 * on in the Style panel of the review tabs.
 */
function SubjectMismatchNotice({ storyboard }: { storyboard: NonNullable<EditProjectDetail['storyboard']> }) {
  const subjectNames = (storyboard.subjects ?? []).filter((s) => s.role === 'protagonist' || s.role === 'supporting').slice(0, 3).map((s) => s.name);
  const list = subjectNames.length ? subjectNames.join(', ') : 'your story';
  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning" role="status">
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
      <p>
        We turned the style&rsquo;s painted scene off because this story is about <span className="font-semibold">{list}</span>, which the fixed painted scene cannot depict. The style&rsquo;s atmosphere (colour, light, texture) still plays, and the subject is carried by the on-screen graphics. You can turn the painted scene back on in the Style tab.
      </p>
    </div>
  );
}

function SubjectImagesNotice({ storyboard }: { storyboard: NonNullable<EditProjectDetail['storyboard']> }) {
  const imgs = storyboard.subjectImages;
  if (!imgs?.enabled) return null;
  if (imgs.pending) {
    return (
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-3 text-sm text-fg-muted" role="status">
        <Loader2 className="mt-0.5 h-4 w-4 flex-none animate-spin" aria-hidden="true" />
        <p>Rendering your subject imagery… This usually takes under two minutes. Preview stays available while it finishes.</p>
      </div>
    );
  }
  const ready = (imgs.subjects ?? []).filter((s) => s.assetReady).length;
  if (!ready) return null;
  return (
    <div className="mb-5 rounded-xl border border-line bg-surface-2 p-3 text-sm text-fg-muted" role="status">
      Subject imagery ready for {ready} {ready === 1 ? 'character' : 'characters'}. Re-export to bake them into the download.
    </div>
  );
}

function VisualQaCard({
  project,
  onUpdated,
}: {
  project: EditProjectDetail;
  onUpdated: () => void;
}) {
  const qa = project.storyboard?.visualQa;
  if (!qa?.scenes?.length) return null;
  const mismatches = qa.scenes.filter((s) => s.possibleMismatch);
  if (!mismatches.length) return null;
  const [busyIdx, setBusyIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const regen = async (sceneIdx: number) => {
    setBusyIdx(sceneIdx);
    setError(null);
    try {
      await regenerateStoryboardScene(project.id, sceneIdx, 'Make the declared subject clearly visible and performing the declared action in this scene.');
      onUpdated();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not regenerate that scene. Try again.'));
    } finally {
      setBusyIdx(null);
    }
  };
  return (
    <div className="mb-5 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning" role="status">
      <div className="mb-2 flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        Visual QA found possible mismatches
      </div>
      <p className="mb-3 text-warning/90">Overall score {(qa.overallScore * 100).toFixed(0)}%. These scenes may not show the declared subject clearly — regenerate just that scene if it looks wrong.</p>
      <ul className="space-y-2">
        {mismatches.map((s) => (
          <li key={s.sceneIdx} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/20 bg-surface/40 px-3 py-2">
            <span className="text-fg">Scene {s.sceneIdx + 1}{s.note ? ` — ${s.note.slice(0, 120)}` : ''}</span>
            <Button type="button" size="sm" disabled={busyIdx === s.sceneIdx} onClick={() => regen(s.sceneIdx)}>
              {busyIdx === s.sceneIdx ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Regenerate scene
            </Button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-danger">{error}</p>}
    </div>
  );
}

function ExportCard({ project, renderAvailable }: { project: EditProjectDetail; renderAvailable: boolean }) {
  // Scheduled posting lives in the Accounts tab (private beta).
  const canSchedule = useAccountsAccess() === 'granted';
  const navigate = useNavigate();
  const latest = project.renders.at(-1) ?? null;
  const [render, setRender] = useState<RenderInfo | null>(latest);
  // A finished render with `stale: true` was baked from older edits (e.g. the creator switched
  // animation style after exporting). The download would hand them the previous MP4, so the card
  // hides the Download button and shows a single "Re-export with your latest changes" CTA instead.
  const stale = render?.status === 'done' && render.stale === true;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkedVideoId, setLinkedVideoId] = useState(project.linkedVideoId);
  // AI shots still being animated: the export waits for them and starts by itself (owner decision D5).
  const [waitingForShots, setWaitingForShots] = useState(false);
  const shotsInProgress = Boolean(project.shots?.inProgress);

  // Poll an export in progress.
  useEffect(() => {
    if (render?.status !== 'rendering') return;
    const t = setInterval(() => {
      getRender(project.id, render.id)
        .then(setRender)
        .catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, [project.id, render?.id, render?.status]);

  const exportNow = async () => {
    setBusy(true);
    setError(null);
    try {
      const id = await startRender(project.id);
      setWaitingForShots(false);
      setRender({ id, status: 'rendering', progress: 0, error: null });
      track('edit_export_clicked', { project_id: project.id });
    } catch (err) {
      if (apiErrorCode(err) === 'SHOTS_IN_PROGRESS') setWaitingForShots(true);
      else setError(apiErrorMessage(err, 'Could not start the export. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  // The shots landed (the page refreshes while they are made): start the export that was waiting.
  useEffect(() => {
    if (waitingForShots && !shotsInProgress && !busy) void exportNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForShots, shotsInProgress]);

  const download = async () => {
    if (!render) return;
    try {
      const fresh = await getRender(project.id, render.id);
      // A late in-session edit (e.g. the creator switched animation style between export and click)
      // would otherwise hand them the previous MP4. Refuse and point them at the re-export.
      if (fresh.stale) {
        setRender(fresh);
        setError('Your edits changed since this export. Click "Re-export with your latest changes" to render a fresh MP4.');
        return;
      }
      if (fresh.downloadUrl) window.location.assign(fresh.downloadUrl);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not get the download. Try again.'));
    }
  };

  const score = async () => {
    setBusy(true);
    setError(null);
    try {
      const videoId = await scoreEdit(project.id);
      setLinkedVideoId(videoId);
      navigate(`/videos/${videoId}`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not start scoring. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <h2 className="text-base font-semibold text-fg">Export</h2>
      {!renderAvailable ? (
        <p className="mt-1 text-sm text-fg-muted">Export is being set up. Your edit is saved, so you can export it as soon as it&rsquo;s ready.</p>
      ) : waitingForShots ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-fg-muted" aria-live="polite">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          Finishing your shots… The export starts by itself when they&rsquo;re ready.
        </p>
      ) : render?.status === 'rendering' ? (
        <div className="mt-2" aria-live="polite">
          <p className="tabular text-sm text-fg-muted">Rendering your MP4… {render.progress}%</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas">
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(4, render.progress)}%` }} />
          </div>
        </div>
      ) : render?.status === 'done' ? (
        <div className="mt-3 space-y-2">
          {stale && (
            <p role="status" className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              Your edits changed since this export (e.g. a new animation style). Re-export to include them in the MP4.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {stale ? (
              <Button onClick={() => void exportNow()} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
                Re-export with your latest changes
              </Button>
            ) : (
              <Button onClick={() => void download()}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download MP4
              </Button>
            )}
            {linkedVideoId ? (
              <ButtonLink to={`/videos/${linkedVideoId}`} variant="secondary">
                See the new score
              </ButtonLink>
            ) : (
              <Button variant="secondary" onClick={() => void score()} disabled={busy || stale}>
                Score this edit
              </Button>
            )}
            {!stale && canSchedule && (
              <ButtonLink to={`/accounts?tab=posts&project=${project.id}`} variant="secondary" onClick={() => track('edit_schedule_clicked', { project_id: project.id })}>
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Schedule post
              </ButtonLink>
            )}
            {!stale && (
              <Button variant="ghost" onClick={() => void exportNow()} disabled={busy}>
                Export again
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-fg-muted">Renders a 1080×1920 MP4 with every change you made here.</p>
          {render?.status === 'failed' && <p className="mt-2 text-sm text-danger">{render.error ?? 'The last export failed.'}</p>}
          <Button className="mt-3" onClick={() => void exportNow()} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
            Export MP4
          </Button>
        </>
      )}
      {render?.status === 'done' && !linkedVideoId && <p className="mt-2 text-xs text-fg-subtle">Scoring runs a normal analysis and uses one from your plan.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** One edit: progress while it's being made, then the live preview, review controls and export. */
export default function EditProjectPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  // The same page serves the Editor (/editor/:id) and the Skills Editor (/skills/:id).
  const base = useLocation().pathname.startsWith('/skills') ? '/skills' : '/editor';
  const [project, setProject] = useState<EditProjectDetail | null>(null);
  const [props, setProps] = useState<PreviewProps | null>(null);
  const [edits, setEdits] = useState<Edits>({});
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'error'>('idle');
  const [renderAvailable, setRenderAvailable] = useState(true);
  const saveSeq = useRef(0);

  const load = useCallback(async () => {
    try {
      const p = await getEditProject(projectId);
      setProject(p);
      setProps(p.props);
      setEdits(p.edits ?? {});
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load this edit.'));
    }
  }, [projectId]);

  useEffect(() => {
    void load();
    getEditorUsage()
      .then((u) => setRenderAvailable(u.renderAvailable))
      .catch(() => {});
  }, [load]);

  // Poll while the edit is being made.
  const working = project ? IN_PROGRESS.includes(project.status) : false;
  useEffect(() => {
    if (!working) return;
    const t = setInterval(() => void load(), 3000);
    return () => clearInterval(t);
  }, [working, load]);
  // AI shots: refresh while moments are picked, pictures drawn or shots animated.
  const shotsWorking = !working && shotsBusy(project);
  useEffect(() => {
    if (!shotsWorking) return;
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [shotsWorking, load]);

  const persist = useCallback(
    async (patch: Edits) => {
      const seq = ++saveSeq.current;
      setSaveState('saving');
      try {
        const res = await saveEdits(projectId, patch);
        if (seq !== saveSeq.current) return;
        setEdits(res.edits);
        setProps(res.props);
        setSaveState('idle');
      } catch (err) {
        if (seq !== saveSeq.current) return;
        setSaveState('error');
        setError(apiErrorMessage(err, 'Could not save that change.'));
      }
    },
    [projectId]
  );

  const onEdit = (patch: Edits) => {
    setEdits((e) => ({ ...e, ...patch }));
    track('edit_change_toggled', { project_id: projectId, change: Object.keys(patch)[0] ?? 'unknown' });
    void persist(patch);
  };
  const onEditText = (i: number, text: string) => void persist({ captionText: { [i]: text } });

  const onRegenerate = async (note: string) => {
    try {
      await regenerateEdit(projectId, note);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not redo the edit. Try again.'));
    }
  };

  const onDelete = async () => {
    if (!window.confirm('Delete this edit and its files? This cannot be undone.')) return;
    try {
      await deleteEditProject(projectId);
      navigate(base);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete this edit.'));
    }
  };

  return (
    <UserPage>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link to={base} className="app-focus inline-flex items-center gap-1 rounded text-sm text-fg-muted hover:text-fg">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All edits
          </Link>
          {project && !working && (
            <Button variant="ghost" size="sm" onClick={() => void onDelete()}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          )}
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </p>
        )}

        {!project ? (
          !error && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
              <Skeleton className="aspect-[9/16] w-full max-w-[360px]" />
              <Skeleton className="h-96" />
            </div>
          )
        ) : working ? (
          <ProcessingSteps project={project} />
        ) : project.status === 'choosing' && project.storyboard ? (
          <StoryboardChooser
            project={project}
            onDone={(done) => {
              setProject(done);
              setProps(done.props);
              setEdits(done.edits ?? {});
            }}
            onRegenerated={load}
          />
        ) : project.status === 'failed' ? (
          <div className="mx-auto max-w-lg rounded-xl border border-line bg-surface p-6 text-center">
            <h1 className="text-lg font-semibold text-fg">This edit didn&rsquo;t finish</h1>
            <p className="mt-1 text-sm text-fg-muted">{project.error ?? 'Something went wrong. This did not use up an edit.'}</p>
            <ButtonLink to={base} className="mt-4">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              Start a new edit
            </ButtonLink>
          </div>
        ) : project.plan && props && (project.proxyUrl || project.kind === 'storyboard') ? (
          <>
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="truncate text-xl font-semibold text-fg">{project.title}</h1>
              <span className="text-xs text-fg-subtle" aria-live="polite">
                {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'All changes saved'}
              </span>
            </div>
            {project.error && <p className="mb-4 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">{project.error}</p>}
            {project.storyboard?.autoDisabledScene && (
              <SubjectMismatchNotice storyboard={project.storyboard} />
            )}
            {project.storyboard && <SubjectImagesNotice storyboard={project.storyboard} />}
            {project.storyboard?.visualQa && <VisualQaCard project={project} onUpdated={load} />}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
              <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                <Preview props={props} proxyUrl={project.proxyUrl} originalSec={project.source?.durationSec ?? null} />
                <ExportCard project={project} renderAvailable={renderAvailable} />
                {project.kind !== 'storyboard' && <FootageDisclaimer compact withShots={Boolean(project.shots)} />}
              </div>
              <div className="min-w-0 space-y-4">
              {project.shots && <ShotsCard project={project} edits={edits} onEdit={onEdit} onChanged={() => void load()} />}
              <div className="min-w-0 rounded-xl border border-line bg-surface p-4">
                <ReviewPanel project={project} props={props} edits={edits} onEdit={onEdit} onEditText={onEditText} onRegenerate={onRegenerate} />
              </div>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-fg-muted">This edit is no longer available.</p>
        )}
      </div>
    </UserPage>
  );
}
