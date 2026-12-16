import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Thumbnail } from '@remotion/player';
import { EditComposition } from '@/remotion/EditComposition';
import type { EditProps } from '@/remotion/types';
import type { EditProjectDetail, ShotItem, ShotsView } from '@/api/editor';
import ShotsCard, { shotsBusy } from './ShotsCard';
import { FootageDisclaimer } from './Disclaimer';

const item = (id: string, status: ShotItem['status'], extra: Partial<ShotItem> = {}): ShotItem => ({
  id,
  status,
  slot: { sourceStart: 4, sourceEnd: 7, beat: 'we drove twelve hours through the desert', subject: 'a car', shot: 'a dusty car on a desert road', camera: 'tracking', framing: 'full' },
  stills: status === 'planned' || status === 'still_pending' ? [] : [{ index: 0, url: `https://s3.test/${id}.png`, qa: null }],
  approvedStill: status === 'approved' ? 0 : null,
  stillUrl: status === 'approved' ? `https://s3.test/${id}.png` : null,
  videoUrl: status === 'ready' ? `https://s3.test/${id}.mp4` : null,
  redosLeft: 3,
  error: null,
  ...extra,
});

const view = (items: ShotItem[], extra: Partial<ShotsView> = {}): ShotsView => ({
  planState: 'done',
  planError: null,
  items,
  maxPerEdit: 6,
  maxStillsPerShot: 4,
  balance: { available: 5, monthlyLeft: 5, packBalance: 0, allowance: 5, resetsOn: '2027-01-01' },
  inProgress: items.some((s) => s.status === 'video_pending'),
  ...extra,
});

const project = (shots: ShotsView | null) => ({ id: 'p1', shots }) as unknown as EditProjectDetail;
const render = (shots: ShotsView | null) => renderToStaticMarkup(<ShotsCard project={project(shots)} edits={{}} onEdit={() => {}} onChanged={() => {}} />);

describe('AI shots card', () => {
  it('renders nothing when shots are off for the account', () => {
    expect(render(null)).toBe('');
  });

  it('shows each shot with its line, picture and actions, and the make button with the cost', () => {
    const html = render(view([item('sh1', 'still_ready'), item('sh2', 'approved'), item('sh3', 'approved')]));
    expect(html).toContain('AI shots');
    expect(html).toContain('5 shots left');
    expect(html).toContain('we drove twelve hours through the desert');
    expect(html).toContain('https://s3.test/sh1.png');
    expect(html).toContain('Approve');
    expect(html).toContain('Make 2 shots');
    expect(html).toContain('Uses 2 shots · You have 5 left');
  });

  it('cannot make more shots than are left', () => {
    const html = render(view([item('sh1', 'approved'), item('sh2', 'approved')], { balance: { available: 1, monthlyLeft: 1, packBalance: 0, allowance: 5, resetsOn: '2027-01-01' } }));
    expect(html).toMatch(/<button[^>]*disabled[^>]*>.*Make 2 shots/s);
    expect(html).toContain('You have 1 shots left this period');
  });

  it('says when moments are being found, and when there is nothing to show', () => {
    expect(render(view([], { planState: 'planning' }))).toContain('Finding the moments worth showing');
    expect(render(view([]))).toContain('Nothing in this video needs a shot');
  });

  it('made shots play their clip and carry the AI label reminder', () => {
    const html = render(view([item('sh1', 'ready')]));
    expect(html).toContain('<video');
    expect(html).toContain('https://s3.test/sh1.mp4');
    expect(html).toContain('label videos with AI-generated content');
    expect(html).not.toContain('Find new moments');
  });

  it('keeps refreshing while anything is being made', () => {
    expect(shotsBusy(project(view([item('sh1', 'video_pending')])))).toBe(true);
    expect(shotsBusy(project(view([], { planState: 'planning' })))).toBe(true);
    expect(shotsBusy(project(view([item('sh1', 'ready')])))).toBe(false);
    expect(shotsBusy(project(null))).toBe(false);
  });

  it('the footage notice says AI shots are added only when approved', () => {
    expect(renderToStaticMarkup(<FootageDisclaimer compact withShots />)).toContain('AI-generated shots only where you approve them');
    expect(renderToStaticMarkup(<FootageDisclaimer compact />)).toContain('works only with the footage you upload');
  });
});

describe('composition with AI shots', () => {
  const base: EditProps = {
    width: 1080,
    height: 1920,
    fps: 30,
    durationInFrames: 120,
    timeline: [{ id: 's1', segId: 's1', srcStart: 0, srcEnd: 4, outStartFrame: 0, durationFrames: 120 }],
    captions: null,
    hook: null,
    zooms: [],
    sfx: [],
    music: null,
    framing: { mode: 'fill', focusX: 0.5 },
    videoUrl: 'https://example.invalid/proxy.mp4',
    musicUrl: null,
    sfxUrls: {},
    cutaways: [{ id: 'sh1', startFrame: 80, durationFrames: 40, kind: 'still', src: 'https://s3.test/sh1.png', framing: 'full', made: false }],
  };

  const frameAt = (frame: number, skill?: EditProps['skill']) =>
    renderToStaticMarkup(<Thumbnail component={EditComposition} inputProps={{ ...base, skill }} durationInFrames={120} compositionWidth={1080} compositionHeight={1920} fps={30} frameToDisplay={frame} />);
  // Shots load invisibly 30 frames ahead, so frame 10 is well before the shot (frame 80).
  // The picture of a shot not animated yet gets a slow push-in (scale above 1); Remotion fills in its src after mount.
  const shotPicture = /<img[^>]*transform:scale\(1\.\d+\)/;

  it('draws the shot only while it plays: standard look, Remotion Reel, a full-frame style and a window style', () => {
    const skills: (EditProps['skill'] | undefined)[] = [
      undefined,
      { id: 'remotion-reel', version: 1, hookVariant: 'white', hookLines: [] },
      { id: 'briefing-board', version: 1, hookVariant: 'white', hookLines: [] },
    ];
    for (const skill of skills) {
      expect(frameAt(95, skill), skill?.id ?? 'standard').toMatch(shotPicture);
      expect(frameAt(10, skill), skill?.id ?? 'standard').not.toMatch(shotPicture);
    }
  });
});
