import type { CSSProperties } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, Video, getRemotionEnvironment, interpolate, useCurrentFrame } from 'remotion';
import type { Cutaway } from './types';

/**
 * Generated Shots: short AI-made shots that cut away from the speaker on the moments they describe
 * (backend service/editor/shots). The layer is drawn wherever the style shows the camera (full frame,
 * inside its window, or over its painted scene), so it works in every style without per-style code,
 * and it shares the footage's grade and camera moves.
 *
 * A made shot plays its clip (muted: the creator's voice carries on). A shot not animated yet shows its
 * picture with a slow push-in, in the preview only; the backend never sends pictures to an export.
 */

const FADE = 4;
const COVER: CSSProperties = { width: '100%', height: '100%', objectFit: 'cover' };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

function Shot({ c }: { c: Cutaway }) {
  const frame = useCurrentFrame();
  const fade = Math.min(FADE, Math.floor(c.durationFrames / 3));
  const opacity = fade > 0 ? interpolate(frame, [0, fade, c.durationFrames - fade, c.durationFrames], [0, 1, 1, 0], clamp) : 1;
  // A still gets the movement a clip would have had.
  const push = c.kind === 'still' ? interpolate(frame, [0, c.durationFrames], [1.02, 1.12], clamp) : 1;
  const rendering = getRemotionEnvironment().isRendering;
  return (
    <AbsoluteFill style={{ opacity, backgroundColor: '#000' }}>
      {c.kind === 'video' ? (
        rendering ? (
          <OffthreadVideo src={c.src} muted style={COVER} />
        ) : (
          <Video src={c.src} muted style={COVER} pauseWhenBuffering />
        )
      ) : (
        <Img src={c.src} style={{ ...COVER, transform: `scale(${push})` }} />
      )}
    </AbsoluteFill>
  );
}

export function Cutaways({ items }: { items: Cutaway[] }) {
  return (
    <>
      {items.map((c) => (
        <Sequence key={c.id} from={c.startFrame} durationInFrames={c.durationFrames} premountFor={30}>
          <Shot c={c} />
        </Sequence>
      ))}
    </>
  );
}
