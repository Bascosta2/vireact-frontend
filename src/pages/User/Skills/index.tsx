import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, BookOpen, Box, Brush, Check, ChevronLeft, ChevronRight, Clock, Film, Gamepad2, GraduationCap, Music, Newspaper, Palette, Search, ShoppingBag, Smile, User } from 'lucide-react';
import UserPage from '@/components/Layout/UserPage';
import { PageHeader } from '@/components/app/PageHeader';
import { Dropzone } from '@/components/app/Dropzone';
import { Skeleton } from '@/components/app/Skeleton';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { apiErrorCode, apiErrorMessage } from '@/api/analytics';
import {
  confirmEditUpload, createEditProject, getEditorUsage, listEditProjects, uploadToStorage, IN_PROGRESS,
  type EditorUsage, type EditProjectSummary,
} from '@/api/editor';
import type { StyleCategory } from '@/remotion/styles/covers';
import { FootageDisclaimer } from '../Editor/Disclaimer';
import { ACCEPT, TYPES, EditAllowance, LockedCard, ProjectList, UploadProgress } from '../Editor/shared';
import { isFreePlan, resetDate } from '../Editor/usage';
import { SKILLS, skillById, type EditingSkill } from './catalog';
import { ShowcasePlayer, StyleTile } from './ShowcasePlayer';
import { StoryForm } from './StoryForm';

/**
 * Skills Editor: a library of editing skills (each ported from a Claude skill), every one with showcase
 * clips of what it does. Pick a skill, upload raw footage, and the AI edit follows that skill. Same plan
 * limits, upload flow and review page as the Editor.
 *
 * The library is grouped by what each skill is for (a primary category; a skill can also be tagged into
 * other sections): talking heads, looks for any footage, animated storytelling, explainers, data, product,
 * news, retro, 3D and motion, cartoon, gaming, art and print, and music. Chips filter it to one section and
 * a search box finds a skill by name or use. Covers are pre-rendered stills (public/skill-covers); only the
 * selected skill's showcase plays, so the page stays light.
 */

const SECTIONS: { id: StyleCategory; title: string; blurb: string; icon: typeof User }[] = [
  { id: 'talking-head', title: 'For talking-head videos', blurb: 'Made for you on camera: the hook above your head, captions under your chin, graphics around your face.', icon: User },
  { id: 'any-footage', title: 'Looks for any footage', blurb: 'Restyle whatever you filmed or recorded: gameplay, product shots, b-roll, app and screen recordings.', icon: Palette },
  { id: 'storytelling', title: 'Animated storytelling', blurb: 'No camera needed: the style draws a whole animated world and your voice tells the story.', icon: BookOpen },
  { id: 'explainer', title: 'Explainers and diagrams', blurb: 'You in a bubble while the idea is drawn around you: boards, blueprints, maps and machines.', icon: GraduationCap },
  { id: 'data', title: 'Data and numbers', blurb: 'Your numbers become things: coin stacks, pencil charts, spreadsheets and models.', icon: BarChart3 },
  { id: 'product', title: 'Product and ads', blurb: 'Launch films, packshots, teardowns, app demos and screencasts.', icon: ShoppingBag },
  { id: 'news', title: 'News and documentary', blurb: 'On-air packages, investigations, briefings, archives and countdowns.', icon: Newspaper },
  { id: 'retro', title: 'Retro, film and TV', blurb: 'Newsreels, silent film, camcorder tape, terminals, thermal and X-ray cameras.', icon: Film },
  { id: 'motion', title: '3D, neon and motion', blurb: 'Synthwave, neon, holograms, galaxies, glitch, chrome and point clouds.', icon: Box },
  { id: 'cartoon', title: 'Cartoon and characters', blurb: 'Clay, doodles, toons, anime, manga, game shows and a mascot that reacts to you.', icon: Smile },
  { id: 'gaming', title: 'Gaming', blurb: 'Pixel effects, microgames and game-world looks for gameplay and streams.', icon: Gamepad2 },
  { id: 'art', title: 'Art and print', blurb: 'Real media drawn in code: woodcut, risograph, pop art, stained glass, paper-cuts and more.', icon: Brush },
  { id: 'music', title: 'Music and beat', blurb: 'Edits that move with your voice: beat cards, audiograms, kinetic type and city rhythms.', icon: Music },
];

/** What to upload, by how the skill lays out the picture. */
const UPLOAD_HINT = {
  'talking-head': 'A talking-head take works best.',
  'any-footage': 'Any footage works: you on camera, gameplay, a product, b-roll or a screen recording.',
  story: 'Record yourself telling the story: any video works, only your voice is used and the picture is drawn.',
  explainer: 'Record yourself explaining: you stay on screen in a bubble while the scene is drawn around you.',
} as const;

const hintFor = (skill: EditingSkill) =>
  skill.layout === 'story' ? UPLOAD_HINT.story : skill.layout === 'explainer' ? UPLOAD_HINT.explainer : skill.category === 'talking-head' ? UPLOAD_HINT['talking-head'] : UPLOAD_HINT['any-footage'];

/** Skills in a section: its own, then those tagged into it. */
const inSection = (id: StyleCategory) => [...SKILLS.filter((x) => x.category === id), ...SKILLS.filter((x) => x.category !== id && x.tags.includes(id))];

/** A chip's short label ("Talking-head videos", "Gaming"). */
const chipLabel = (title: string) => title.replace(/^For /, '').replace(/^./, (m) => m.toUpperCase());

type CategoryFilter = StyleCategory | 'all';

/** Keep the scroll controls outside the rail so no category is obscured. */
function CategoryRail({ filter, onFilter }: { filter: CategoryFilter; onFilter: (id: CategoryFilter) => void }) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [rail, setRail] = useState({ left: false, right: false });

  const updateRail = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setRail({
      left: el.scrollLeft > 4,
      right: el.scrollLeft < max - 4,
    });
  }, []);

  useEffect(() => {
    updateRail();
    window.addEventListener('resize', updateRail);
    return () => window.removeEventListener('resize', updateRail);
  }, [updateRail]);

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.65), behavior: reduced ? 'auto' : 'smooth' });
  };

  const arrow = (dir: -1 | 1, enabled: boolean) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Scroll categories left' : 'Scroll categories right'}
      disabled={!enabled}
      onClick={() => scrollRail(dir)}
      className="app-focus app-quiet grid size-8 shrink-0 place-items-center disabled:opacity-40"
    >
      {dir < 0 ? <ChevronLeft className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
    </button>
  );

  return (
    <div className="mb-5 flex items-center gap-1">
      {arrow(-1, rail.left)}
      <div
        ref={railRef}
        onScroll={updateRail}
        className="scrollbar-hide flex min-w-0 flex-1 scroll-px-1 gap-1 overflow-x-auto p-1"
        role="group"
        aria-label="Skill categories"
      >
        {[{ id: 'all' as const, title: 'All' }, ...SECTIONS].map((c) => {
          const n = c.id === 'all' ? SKILLS.length : inSection(c.id).length;
          const on = filter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => onFilter(c.id)}
              className={cn('app-focus inline-flex h-8 shrink-0 items-center gap-1.5 rounded px-3 text-sm font-medium', on ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:bg-surface hover:text-fg')}
            >
              {chipLabel(c.title)}
              <span className="tabular text-xs text-fg-subtle">{n}</span>
            </button>
          );
        })}
      </div>
      {arrow(1, rail.right)}
    </div>
  );
}

function FeatureTile({ f, skill }: { f: EditingSkill['features'][number]; skill: EditingSkill }) {
  return (
    <li className="flex items-start gap-4 py-3">
      {f.showcase && <ShowcasePlayer showcase={f.showcase} label={`${skill.name}: ${f.title} showcase`} className="w-24 shrink-0 sm:w-32" />}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold text-fg">{f.title}</h4>
          {f.status === 'live' ? (
            <span className="app-badge bg-surface-raised text-fg-muted">
              <Check className="h-3 w-3" aria-hidden="true" /> In your edit
            </span>
          ) : (
            <span className="app-badge bg-surface-raised text-fg-muted">
              <Clock className="h-3 w-3" aria-hidden="true" /> Preview only
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-muted">{f.what}</p>
      </div>
    </li>
  );
}

/**
 * Optional short brief: "describe how you want the animation to be". Sent with the upload to the
 * planner as top-priority steering so graphics, illustrations and transitions line up with the
 * creator's intent (e.g. "visualize my tech workflow as numbered steps with a small icon on each").
 * Empty by default; hidden inside a disclosure so it never crowds the dropzone.
 */
function AnimationBrief({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const left = Math.max(0, 500 - value.length);
  const near = left <= 50;
  return (
    <details className="group">
      <summary className="app-focus flex min-h-8 cursor-pointer select-none items-center gap-2 text-sm text-fg">
        <ChevronRight className="h-4 w-4 text-fg-muted transition group-open:rotate-90" aria-hidden="true" />
        <span className="font-medium">Describe your animation <span className="text-fg-subtle">(optional)</span></span>
        <span className="ml-auto hidden text-xs text-fg-muted sm:block group-open:sm:hidden">Add a short brief to tailor the graphics</span>
      </summary>
      <div className="pt-2">
        <label htmlFor="animation-brief" className="sr-only">Describe your animation</label>
        <textarea
          id="animation-brief"
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="e.g. Visualize my tech workflow as numbered steps with a small icon on each. Use a chart when I compare the two tools."
          className="app-input block w-full resize-y"
        />
        <div className="mt-2 flex items-start justify-between gap-3 text-xs">
          <p className="text-fg-muted">The AI follows your brief where it can (graphics, visuals, hook, transitions), on top of the skill&rsquo;s own style.</p>
          <p aria-live="polite" className={cn('tabular shrink-0', near ? 'text-warning' : 'text-fg-subtle')}>{left} left</p>
        </div>
      </div>
    </details>
  );
}

export default function SkillsEditor() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // ?skill=<id> opens the library on that skill (links from elsewhere in the app, shared links).
  const [selectedId, setSelectedId] = useState(() => skillById(params.get('skill'))?.id ?? SKILLS[0].id);
  const skill = SKILLS.find((s) => s.id === selectedId) ?? SKILLS[0];
  const detailRef = useRef<HTMLElement | null>(null);
  const select = (id: EditingSkill['id']) => {
    setSelectedId(id);
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set('skill', id);
      return next;
    }, { replace: true });
    track('skill_selected', { skill: id });
    // On a phone the details are far below the grid: bring them into view.
    detailRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  };
  // Two ways to use a skill: edit an uploaded video, or animate a typed idea (?mode=story).
  const [mode, setMode] = useState<'upload' | 'story'>(() => (params.get('mode') === 'story' ? 'story' : 'upload'));
  const [filter, setFilter] = useState<StyleCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  // A search or a chip shows one flat grid; otherwise the library shows every section.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && filter === 'all') return null;
    const pool = filter === 'all' ? SKILLS : inSection(filter);
    return q ? pool.filter((x) => `${x.name} ${x.bestFor ?? ''} ${x.tagline} ${x.shown}`.toLowerCase().includes(q)) : pool;
  }, [filter, query]);
  const [usage, setUsage] = useState<EditorUsage | null>(null);
  const [projects, setProjects] = useState<EditProjectSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [inProgressId, setInProgressId] = useState<string | null>(null);
  const [upload, setUpload] = useState<{ name: string; pct: number } | null>(null);
  // Optional creator brief: tells the planner how the creator wants the animation to feel. Passed to Claude as top-priority steering.
  const [animationNote, setAnimationNote] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, list] = await Promise.all([getEditorUsage(), listEditProjects('any')]);
      setUsage(u);
      setProjects(list);
      setLoadError(null);
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Could not load the Skills Editor. Try again.'));
    }
  }, []);

  useEffect(() => {
    track('skills_viewed', {});
    void load();
    return () => abortRef.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!projects?.some((p) => IN_PROGRESS.includes(p.status))) return;
    const t = setInterval(() => void listEditProjects('any').then(setProjects).catch(() => {}), 5000);
    return () => clearInterval(t);
  }, [projects]);

  const onFile = async (file: File) => {
    setUploadError(null);
    setInProgressId(null);
    if (!usage) return;
    if (!TYPES.has(file.type)) return setUploadError('Upload an MP4, MOV, WebM or MKV video.');
    if (file.size > usage.maxUploadBytes) return setUploadError('Videos can be up to 500 MB.');
    const controller = new AbortController();
    abortRef.current = controller;
    setUpload({ name: file.name, pct: 0 });
    try {
      const { project, upload: target } = await createEditProject(file, skill.id, animationNote);
      track('skill_edit_started', { skill: skill.id });
      await uploadToStorage(target.url, file, target.headers, (pct) => setUpload({ name: file.name, pct }), controller.signal);
      await confirmEditUpload(project.id);
      navigate(`/skills/${project.id}`);
    } catch (err) {
      const code = apiErrorCode(err);
      if (code === 'EDIT_IN_PROGRESS') {
        const busy = projects?.find((p) => IN_PROGRESS.includes(p.status));
        if (busy) setInProgressId(busy.id);
      }
      if (code === 'UPGRADE_REQUIRED' || code === 'EDITOR_LIMIT') void load();
      setUploadError(apiErrorMessage(err, err instanceof Error && err.message ? err.message : 'Upload failed. Try again.'));
      setUpload(null);
    }
  };

  return (
    <UserPage>
      <div className="min-w-0 py-6">
        <PageHeader
          title="Skills Editor"
          subtitle="Pick an editing skill, upload your raw footage, and the AI edit follows that skill's style. Watch what each skill does before you use it."
          actions={usage ? <EditAllowance usage={usage} /> : null}
        />

        {loadError && (
          <p role="alert" className="mb-4 text-sm text-danger">{loadError}</p>
        )}

        <section aria-labelledby="library-heading" className="mb-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2 id="library-heading">
              Skill library <span className="text-sm font-normal text-fg-subtle">({SKILLS.length} skills)</span>
            </h2>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Search skills</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search: neon, podcast, pixel, blueprint..."
                className="app-input w-full pl-9"
              />
            </label>
          </div>
          <CategoryRail filter={filter} onFilter={setFilter} />
          {visible ? (
            visible.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {visible.map((x) => (
                  <StyleTile key={x.id} skill={x} selected={x.id === skill.id} onSelect={() => select(x.id)} />
                ))}
              </div>
            ) : (
              <p className="app-panel p-4 text-sm text-fg-muted [overflow-wrap:anywhere]">
                No skill matches &ldquo;{query}&rdquo;. Try a medium (ink, neon, pixel) or a use (podcast, product, history).
              </p>
            )
          ) : SECTIONS.map((sec, k) => (
            <div key={sec.id} className={k ? 'mt-8' : ''}>
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="flex items-center gap-2">
                  <sec.icon className="text-fg-muted" aria-hidden="true" />
                  {sec.title}
                </h3>
                <p className="text-xs text-fg-subtle">{sec.blurb}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {SKILLS.filter((x) => x.category === sec.id).map((x) => (
                  <StyleTile key={x.id} skill={x} selected={x.id === skill.id} onSelect={() => select(x.id)} />
                ))}
              </div>
            </div>
          ))}
        </section>

        <section ref={detailRef} aria-labelledby="skill-heading" className="mb-8 grid scroll-mt-6 grid-cols-1 gap-6 border-t border-line pt-6 lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
          <div className="min-w-0">
            {/* Keyed so switching skills starts the new showcase from its first frame. */}
            <ShowcasePlayer key={skill.id} showcase={skill.hero} label={`${skill.name}: everything together`} className="mx-auto w-full max-w-[320px]" />
            <p className="mt-2 text-center text-xs text-fg-subtle">Sample footage and sample captions.</p>
          </div>
          <div className="min-w-0">
            <h2 id="skill-heading">{skill.name}</h2>
            <p className="mt-1 text-sm text-fg-muted">{skill.tagline}</p>
            {skill.bestFor && (
              <p className="mt-2 text-sm text-fg">
                <span className="text-fg-subtle">Best for: </span>
                {skill.bestFor}
              </p>
            )}

            <h3 className="app-label mb-2 mt-6">What it does</h3>
            <ol className="space-y-2">
              {skill.how.map((step) => (
                <li key={step} className="text-sm text-fg">{step}</li>
              ))}
            </ol>

            <h3 className="app-label mb-2 mt-6">What&rsquo;s in it</h3>
            <ul className="divide-y divide-line">
              {skill.features.map((f) => <FeatureTile key={f.id} f={f} skill={skill} />)}
            </ul>

            <h3 className="app-label mb-2 mt-6">Rules it edits by</h3>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {skill.rules.map((r) => (
                <div key={r.title}>
                  <dt className="text-sm font-medium text-fg">{r.title}</dt>
                  <dd className="mt-1 text-xs text-fg-muted">{r.what}</dd>
                </div>
              ))}
            </dl>

            {skill.notYet && skill.notYet.length > 0 && <p className="mt-6 text-xs text-fg-subtle">Not in this version yet: {skill.notYet.join(' · ')}.</p>}
          </div>
        </section>

        <section aria-labelledby="use-heading" className="mb-8 space-y-3 border-t border-line pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="use-heading">
              {mode === 'story' ? `Animate a story with ${skill.name}` : `Edit a video with ${skill.name}`}
            </h2>
            <div className="flex flex-wrap gap-1" role="group" aria-label="How to use this skill">
              {(
                [
                  ['upload', 'Upload a video'],
                  ['story', 'Type an idea'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => {
                    setMode(m);
                    track('skills_mode_switched', { mode: m });
                  }}
                  className={cn('app-focus h-8 rounded px-3 text-sm font-medium', mode === m ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:text-fg')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {mode === 'upload' && <FootageDisclaimer />}
          {!usage ? (
            <Skeleton className="h-48" />
          ) : !usage.available ? (
            <div className="app-panel p-4 text-sm text-fg-muted">The editor is almost ready. Check back soon.</div>
          ) : usage.locked || !usage.canStart ? (
            usage.locked ? (
              <LockedCard usage={usage} />
            ) : (
              <div className="app-panel p-4 text-sm text-fg-muted">
                You&rsquo;ve used all {usage.limit} edits for this period. More unlock on {resetDate(usage)}.
              </div>
            )
          ) : mode === 'story' ? (
            <StoryForm skill={skill} />
          ) : upload ? (
            <UploadProgress {...upload} />
          ) : (
            <>
              <AnimationBrief value={animationNote} onChange={setAnimationNote} />
              <Dropzone
                onFile={(f) => void onFile(f)}
                error={uploadError}
                label={`Drop your ${skill.layout === 'story' ? 'narration' : 'raw'} video here for a ${isFreePlan(usage) ? 'free ' : ''}${skill.name} ${skill.layout === 'story' ? 'story' : 'edit'}`}
                hint={`${hintFor(skill)} MP4, MOV, WebM or MKV. Up to 3 minutes and 500 MB.`}
                accept={ACCEPT}
              />
              {inProgressId && (
                <Link to={`/skills/${inProgressId}`} className="app-focus inline-flex h-8 items-center text-sm font-medium text-fg underline">
                  Open the edit in progress
                </Link>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="skill-edits-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="skill-edits-heading">Your skill edits</h2>
            <Link to="/editor" className="app-focus inline-flex h-8 items-center rounded text-sm text-fg-muted hover:text-fg hover:underline">Open the classic editor</Link>
          </div>
          <ProjectList projects={projects} base="/skills" empty="Edits you make with a skill will show up here." />
        </section>
      </div>
    </UserPage>
  );
}
