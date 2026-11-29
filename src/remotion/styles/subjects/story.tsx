/**
 * Non-marine story subjects for SubjectDraw: characters, vehicles, nature, fauna, abstract.
 * Palette-driven so each painted theme can tint them.
 */
import type { ReactNode } from 'react';
import { AbsoluteFill } from 'remotion';
import { H, W } from '../theme';
import { foldId } from '../subject-fit';
import type { MarinePalette } from './marine';

export const STORY_EXTRA_VOCABULARY = [
  'person', 'child', 'elder', 'runner', 'silhouette', 'crowd',
  'car', 'plane', 'ship', 'city', 'bridge', 'factory', 'desk', 'laptop',
  'tree', 'forest', 'river', 'desert', 'storm', 'sun', 'moon', 'stars', 'cloud', 'wave', 'cave',
  'bird', 'wolf', 'deer', 'fox', 'horse', 'lion', 'butterfly', 'bee', 'flower', 'seedling',
  'path', 'door', 'bridge_concept', 'clock', 'ladder',
] as const;

export type StoryExtraId = (typeof STORY_EXTRA_VOCABULARY)[number];

const bob = (frame: number, amp = 12, period = 48) => Math.sin(frame / period) * amp;

function Person({ frame, p }: { frame: number; p: MarinePalette }) {
  const y = 980 + bob(frame, 8, 60);
  return (
    <g transform={`translate(${W / 2} ${y})`}>
      <circle cx={0} cy={-160} r={48} fill={p.body} style={{ filter: p.shadow ? `drop-shadow(0 10px 14px ${p.shadow})` : undefined }} />
      <path d="M-70 -90 Q0 -40 70 -90 L90 160 Q0 200 -90 160 Z" fill={p.accent} />
      <circle cx={-16} cy={-168} r={5} fill={p.ink ?? '#0B2036'} />
      <circle cx={16} cy={-168} r={5} fill={p.ink ?? '#0B2036'} />
    </g>
  );
}

function Child({ frame, p }: { frame: number; p: MarinePalette }) {
  const y = 1050 + bob(frame, 10, 40);
  return (
    <g transform={`translate(${W / 2} ${y})`}>
      <circle cx={0} cy={-120} r={38} fill={p.body} />
      <path d="M-50 -70 Q0 -30 50 -70 L60 100 Q0 130 -60 100 Z" fill={p.accent} />
      <path d={`M-40 110 Q-50 ${140 + Math.sin(frame / 8) * 8} -30 170`} stroke={p.body} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={`M40 110 Q50 ${140 + Math.sin(frame / 8 + 1) * 8} 30 170`} stroke={p.body} strokeWidth={14} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Silhouette({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} ${1000 + bob(frame, 6, 70)})`} opacity={0.92}>
      <circle cx={0} cy={-150} r={44} fill={p.ink ?? '#0B2036'} />
      <path d="M-65 -90 Q0 -50 65 -90 L80 180 Q0 210 -80 180 Z" fill={p.ink ?? '#0B2036'} />
    </g>
  );
}

function Crowd({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g>
      {[-220, -80, 60, 200].map((x, k) => (
        <g key={k} transform={`translate(${W / 2 + x} ${1080 + bob(frame + k * 7, 6, 50)})`} opacity={0.85 - k * 0.05}>
          <circle cx={0} cy={-90} r={28} fill={k % 2 ? p.body : p.accent} />
          <path d="M-40 -50 Q0 -20 40 -50 L45 90 Q0 110 -45 90 Z" fill={k % 2 ? p.accent : p.body} />
        </g>
      ))}
    </g>
  );
}

function Car({ frame, p }: { frame: number; p: MarinePalette }) {
  const x = ((frame * 2.2) % (W + 360)) - 180;
  return (
    <g transform={`translate(${x} 1100)`}>
      <rect x={-120} y={-40} width={240} height={70} rx={18} fill={p.body} style={{ filter: p.shadow ? `drop-shadow(0 10px 12px ${p.shadow})` : undefined }} />
      <path d="M-60 -40 L-20 -90 L70 -90 L110 -40 Z" fill={p.accent} />
      <circle cx={-70} cy={40} r={28} fill={p.ink ?? '#0B2036'} />
      <circle cx={80} cy={40} r={28} fill={p.ink ?? '#0B2036'} />
    </g>
  );
}

function Plane({ frame, p }: { frame: number; p: MarinePalette }) {
  const x = ((frame * 2.8) % (W + 400)) - 200;
  const y = 720 + bob(frame, 20, 55);
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.sin(frame / 30) * 4})`}>
      <ellipse cx={0} cy={0} rx={140} ry={28} fill={p.body} />
      <path d="M-20 0 L40 -70 L70 -10 Z" fill={p.accent} />
      <path d="M-20 0 L40 70 L70 10 Z" fill={p.accent} />
      <path d="M110 -6 L160 -30 L160 20 Z" fill={p.body} />
    </g>
  );
}

function Tree({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} ${H - 200})`}>
      <rect x={-18} y={-80} width={36} height={160} rx={6} fill={p.ink ?? '#3A2414'} />
      <circle cx={0} cy={-140} r={110} fill={p.body} style={{ filter: p.shadow ? `drop-shadow(0 12px 16px ${p.shadow})` : undefined }} />
      <circle cx={-50} cy={-180} r={70} fill={p.accent} opacity={0.85} />
      <circle cx={55} cy={-160} r={65} fill={p.accent} opacity={0.75} />
    </g>
  );
}

function Forest({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g>
      {[-280, -100, 80, 260].map((x, k) => (
        <g key={k} transform={`translate(${W / 2 + x} ${H - 180 - (k % 2) * 40})`}>
          <rect x={-12} y={-40} width={24} height={100} fill={p.ink ?? '#3A2414'} />
          <path d={`M0 -180 L70 -20 L-70 -20 Z`} fill={k % 2 ? p.body : p.accent} />
        </g>
      ))}
    </g>
  );
}

function Sun({ frame, p }: { frame: number; p: MarinePalette }) {
  const pulse = 1 + Math.sin(frame / 20) * 0.04;
  return (
    <g transform={`translate(${W / 2} 520) scale(${pulse})`}>
      <circle cx={0} cy={0} r={120} fill={p.body} opacity={0.95} style={{ filter: p.shadow ? `drop-shadow(0 0 40px ${p.accent})` : undefined }} />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return <line key={k} x1={Math.cos(a) * 140} y1={Math.sin(a) * 140} x2={Math.cos(a) * 190} y2={Math.sin(a) * 190} stroke={p.accent} strokeWidth={10} strokeLinecap="round" opacity={0.8} />;
      })}
    </g>
  );
}

function Moon({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} 520)`}>
      <circle cx={0} cy={0} r={110} fill={p.body} opacity={0.95} />
      <circle cx={40} cy={-20} r={90} fill="#061018" opacity={0.55} />
      <circle cx={-30} cy={20} r={18} fill={p.accent} opacity={0.25} />
    </g>
  );
}

function Bird({ frame, p }: { frame: number; p: MarinePalette }) {
  const x = ((frame * 3) % (W + 300)) - 150;
  const flap = Math.sin(frame / 6) * 28;
  return (
    <g transform={`translate(${x} ${700 + bob(frame, 30, 35)})`}>
      <ellipse cx={0} cy={0} rx={28} ry={16} fill={p.body} />
      <path d={`M0 0 Q-60 ${-40 - flap} -110 ${-10 - flap}`} stroke={p.accent} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d={`M0 0 Q60 ${-40 + flap} 110 ${-10 + flap}`} stroke={p.accent} strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Deer({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} ${1100 + bob(frame, 8, 55)})`}>
      <ellipse cx={0} cy={20} rx={110} ry={55} fill={p.body} />
      <circle cx={90} cy={-40} r={36} fill={p.body} />
      <path d="M70 -70 L50 -140 M100 -70 L120 -145" stroke={p.accent} strokeWidth={8} fill="none" strokeLinecap="round" />
      {[-70, -30, 30, 70].map((x) => <rect key={x} x={x - 6} y={60} width={12} height={70} fill={p.ink ?? '#0B2036'} rx={4} />)}
    </g>
  );
}

function Butterfly({ frame, p }: { frame: number; p: MarinePalette }) {
  const flap = 0.7 + Math.sin(frame / 8) * 0.3;
  return (
    <g transform={`translate(${W / 2} ${900 + bob(frame, 40, 30)})`}>
      <ellipse cx={-50} cy={0} rx={55 * flap} ry={70} fill={p.body} opacity={0.9} />
      <ellipse cx={50} cy={0} rx={55 * flap} ry={70} fill={p.accent} opacity={0.9} />
      <rect x={-4} y={-40} width={8} height={80} rx={4} fill={p.ink ?? '#0B2036'} />
    </g>
  );
}

function Flower({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} ${H - 420})`}>
      <rect x={-8} y={40} width={16} height={220} fill={p.accent} />
      {Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2 + frame / 80;
        return <ellipse key={k} cx={Math.cos(a) * 55} cy={Math.sin(a) * 55} rx={28} ry={48} fill={p.body} transform={`rotate(${(a * 180) / Math.PI})`} opacity={0.9} />;
      })}
      <circle cx={0} cy={0} r={28} fill={p.accent} />
    </g>
  );
}

function Door({ frame, p }: { frame: number; p: MarinePalette }) {
  const open = 8 + Math.sin(frame / 40) * 4;
  return (
    <g transform={`translate(${W / 2} 900)`}>
      <rect x={-90} y={-180} width={180} height={320} rx={8} fill={p.body} style={{ filter: p.shadow ? `drop-shadow(0 14px 18px ${p.shadow})` : undefined }} />
      <rect x={-70} y={-150} width={80} height={260} rx={4} fill={p.accent} transform={`skewX(${open})`} opacity={0.85} />
      <circle cx={40} cy={20} r={10} fill={p.ink ?? '#0B2036'} />
    </g>
  );
}

function Clock({ frame, p }: { frame: number; p: MarinePalette }) {
  const ang = (frame / 2) % 360;
  return (
    <g transform={`translate(${W / 2} 900)`}>
      <circle cx={0} cy={0} r={140} fill={p.body} style={{ filter: p.shadow ? `drop-shadow(0 12px 16px ${p.shadow})` : undefined }} />
      <circle cx={0} cy={0} r={120} fill={p.accent} opacity={0.35} />
      <line x1={0} y1={0} x2={0} y2={-80} stroke={p.ink ?? '#0B2036'} strokeWidth={8} strokeLinecap="round" transform={`rotate(${ang})`} />
      <line x1={0} y1={0} x2={55} y2={0} stroke={p.ink ?? '#0B2036'} strokeWidth={6} strokeLinecap="round" transform={`rotate(${ang * 12})`} />
    </g>
  );
}

function Ladder({ _frame, p }: { _frame: number; p: MarinePalette }) {
  return (
    <g transform={`translate(${W / 2} 900) rotate(-12)`}>
      <rect x={-50} y={-200} width={16} height={400} fill={p.body} />
      <rect x={34} y={-200} width={16} height={400} fill={p.body} />
      {[-150, -80, -10, 60, 130].map((y) => <rect key={y} x={-50} y={y} width={100} height={14} fill={p.accent} />)}
    </g>
  );
}

function Storm({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g>
      <ellipse cx={W / 2} cy={480} rx={320} ry={120} fill={p.ink ?? '#1B2430'} opacity={0.85} />
      <ellipse cx={W / 2 - 120} cy={440} rx={180} ry={90} fill={p.body} opacity={0.7} />
      <path d={`M${W / 2} 560 L${W / 2 - 40} 720 L${W / 2 + 10} 720 L${W / 2 - 30} ${860 + Math.sin(frame / 5) * 10}`} stroke={p.accent} strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.9} />
    </g>
  );
}

function Path({ frame, p }: { frame: number; p: MarinePalette }) {
  return (
    <g>
      <path d={`M120 ${H - 100} Q${W / 2} ${900 + bob(frame, 20, 70)} ${W - 120} 500`} stroke={p.body} strokeWidth={70} fill="none" strokeLinecap="round" opacity={0.85} />
      <path d={`M120 ${H - 100} Q${W / 2} ${900 + bob(frame, 20, 70)} ${W - 120} 500`} stroke={p.accent} strokeWidth={24} fill="none" strokeLinecap="round" opacity={0.5} strokeDasharray="40 30" />
    </g>
  );
}

const DRAW: Partial<Record<StoryExtraId, (frame: number, p: MarinePalette) => ReactNode>> = {
  person: (f, p) => <Person frame={f} p={p} />,
  child: (f, p) => <Child frame={f} p={p} />,
  elder: (f, p) => <Person frame={f} p={p} />,
  runner: (f, p) => <Child frame={f} p={p} />,
  silhouette: (f, p) => <Silhouette frame={f} p={p} />,
  crowd: (f, p) => <Crowd frame={f} p={p} />,
  car: (f, p) => <Car frame={f} p={p} />,
  plane: (f, p) => <Plane frame={f} p={p} />,
  ship: (f, p) => <Car frame={f} p={{ ...p, body: p.accent }} />,
  city: (f, p) => <Forest frame={f} p={p} />,
  bridge: (f, p) => <Path frame={f} p={p} />,
  factory: (f, p) => <Door frame={f} p={p} />,
  desk: (f, p) => <Door frame={f} p={p} />,
  laptop: (f, p) => <Door frame={f} p={p} />,
  tree: (f, p) => <Tree frame={f} p={p} />,
  forest: (f, p) => <Forest frame={f} p={p} />,
  river: (f, p) => <Path frame={f} p={p} />,
  desert: (f, p) => <Path frame={f} p={p} />,
  storm: (f, p) => <Storm frame={f} p={p} />,
  sun: (f, p) => <Sun frame={f} p={p} />,
  moon: (f, p) => <Moon frame={f} p={p} />,
  stars: (f, p) => <Sun frame={f} p={p} />,
  cloud: (f, p) => <Storm frame={f} p={p} />,
  wave: (f, p) => <Path frame={f} p={p} />,
  cave: (f, p) => <Door frame={f} p={p} />,
  bird: (f, p) => <Bird frame={f} p={p} />,
  wolf: (f, p) => <Deer frame={f} p={p} />,
  deer: (f, p) => <Deer frame={f} p={p} />,
  fox: (f, p) => <Deer frame={f} p={p} />,
  horse: (f, p) => <Deer frame={f} p={p} />,
  lion: (f, p) => <Deer frame={f} p={p} />,
  butterfly: (f, p) => <Butterfly frame={f} p={p} />,
  bee: (f, p) => <Butterfly frame={f} p={p} />,
  flower: (f, p) => <Flower frame={f} p={p} />,
  seedling: (f, p) => <Tree frame={f} p={p} />,
  path: (f, p) => <Path frame={f} p={p} />,
  door: (f, p) => <Door frame={f} p={p} />,
  bridge_concept: (f, p) => <Path frame={f} p={p} />,
  clock: (f, p) => <Clock frame={f} p={p} />,
  ladder: (f, p) => <Ladder _frame={f} p={p} />,
};

export function resolveStoryExtraId(subject?: string, visualId?: string): StoryExtraId | null {
  for (const candidate of [visualId, subject]) {
    if (!candidate) continue;
    const id = foldId(candidate) as StoryExtraId;
    if (DRAW[id]) return id;
    if (/human|people|man|woman/.test(id)) return 'person';
    if (/kid|boy|girl/.test(id)) return 'child';
    if (/auto|vehicle/.test(id)) return 'car';
    if (/aircraft|jet/.test(id)) return 'plane';
  }
  return null;
}

export function drawStoryExtra(id: StoryExtraId, frame: number, palette: MarinePalette): ReactNode {
  const node = DRAW[id]?.(frame, palette);
  if (!node) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{node}</svg>
    </AbsoluteFill>
  );
}
