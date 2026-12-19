import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { Player, Thumbnail } from '@remotion/player';
import { RemotionReelShowcase, SHOWCASE_FPS, SHOWCASE_FRAMES, SHOWCASE_STILL } from '@/remotion/skills/remotion-reel/Showcase';
import { StyleShowcase } from '@/remotion/styles/Showcase';
import { cn } from '@/lib/utils';
import type { EditingSkill, Showcase } from './catalog';

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** One showcase clip, whichever kind it is. `still` draws it over a still frame of the demo clip. */
function ShowcaseClip({ showcase, still = null }: { showcase: Showcase; still?: string | null }) {
  return showcase.kind === 'style' ? <StyleShowcase style={showcase.id} still={still} /> : <RemotionReelShowcase feature={showcase.id} still={still} />;
}

const SIZE = { compositionWidth: 1080, compositionHeight: 1920, fps: SHOWCASE_FPS, durationInFrames: SHOWCASE_FRAMES } as const;

/** A looping, silent showcase clip. With reduced motion it waits for a click instead of playing on its own. */
export function ShowcasePlayer({ showcase, label, className }: { showcase: Showcase; label: string; className?: string }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);
  return (
    <div className={cn('overflow-hidden rounded bg-surface-raised', className)} role="group" aria-label={label}>
      <Player
        component={ShowcaseClip}
        inputProps={{ showcase }}
        {...SIZE}
        autoPlay={!reduced}
        loop
        controls={reduced}
        clickToPlay
        acknowledgeRemotionLicense
        style={{ width: '100%', aspectRatio: '9 / 16' }}
      />
    </div>
  );
}

/**
 * A still of a showcase for the library. Styles use their pre-rendered cover image
 * (public/skill-covers/<id>.jpg, rendered from the same showcase), lazy-loaded, so a library of 130 cards
 * costs no rendering; the editing skills draw one frame over a still of the demo clip.
 */
export function ShowcaseThumbnail({ showcase, className }: { showcase: Showcase; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div className={cn('aspect-[9/16] overflow-hidden rounded bg-surface-raised', className)} aria-hidden="true">
      {showcase.kind === 'style' ? (
        failed === showcase.id ? (
          <span className="grid h-full place-items-center text-fg-muted"><Film /></span>
        ) : (
          <img src={`/skill-covers/${showcase.id}.jpg`} onError={() => setFailed(showcase.id)} alt="" loading="lazy" decoding="async" width={360} height={640} className="block h-full w-full object-cover" />
        )
      ) : (
        <Thumbnail
          component={ShowcaseClip}
          inputProps={{ showcase, still: SHOWCASE_STILL }}
          {...SIZE}
          frameToDisplay={20}
          style={{ width: '100%', aspectRatio: '9 / 16' }}
        />
      )}
    </div>
  );
}

export function StyleTile({ skill, selected, onSelect }: { skill: EditingSkill; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      title={`${skill.name} · ${skill.bestFor ?? skill.shown}`}
      className="app-focus group min-w-0 rounded text-left"
    >
      <ShowcaseThumbnail showcase={skill.hero} className={cn('w-full', selected ? 'outline-2 outline-white' : 'group-hover:outline-1 group-hover:outline-control')} />
      <span className="mt-2 block truncate text-sm font-medium text-fg">{skill.name}</span>
      <span className="block truncate text-xs text-fg-muted">{skill.shown}</span>
    </button>
  );
}
