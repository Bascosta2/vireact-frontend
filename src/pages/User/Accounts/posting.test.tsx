import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PostingAccount, ScheduledPost } from '@/api/posting';
import { captionLimit, cannotPostReason, composerProblem, defaultScheduleTime, localInputToIso, splitPosts, toLocalInput, type ComposerState } from './posting-helpers';
import { ScheduledPosts } from './ScheduledPosts';

const NOW = new Date(2026, 10, 29, 10, 7).getTime();
const LIMITS = { tiktok: 2200, instagram: 2200, youtube: 5000 };

const ready: ComposerState = {
  hasMedia: true, uploading: false, accountIds: ['a'], platforms: ['youtube'], caption: 'hi', captionMax: 5000, tiktokPrivacy: '',
  tiktokInfoLoaded: true, brandedOn: false, brandChoice: false, when: 'later', scheduledIso: new Date(NOW + 3600e3).toISOString(),
  durationSec: 30, tiktokMaxSec: null, now: NOW, maxAheadDays: 60,
};

const account = (id: string, extra: Partial<PostingAccount> = {}): PostingAccount => ({ id, platform: 'tiktok', handle: 'sam', displayName: null, avatarUrl: null, status: 'active', canPost: true, reason: null, ...extra });
const post = (id: string, extra: Partial<ScheduledPost> = {}): ScheduledPost => ({
  id, groupId: 'g', accountId: 'a', platform: 'tiktok', caption: 'Three hook tips', title: null, options: {}, media: { source: 'upload', fileName: 'hook.mp4', durationSec: 30, projectId: null },
  scheduledAt: new Date(NOW + 3600e3).toISOString(), status: 'scheduled', url: null, note: null, error: null, publishedAt: null, attempts: 0, videoId: null, ...extra,
});

describe('posting composer rules', () => {
  it('names the one thing still blocking the post', () => {
    expect(composerProblem(ready)).toBeNull();
    expect(composerProblem({ ...ready, uploading: true })).toMatch(/finish uploading/);
    expect(composerProblem({ ...ready, hasMedia: false })).toBe('Choose a video.');
    expect(composerProblem({ ...ready, accountIds: [] })).toMatch(/at least one account/);
    expect(composerProblem({ ...ready, caption: 'x'.repeat(2201), captionMax: 2200 })).toMatch(/2200/);
    const tt = { ...ready, platforms: ['tiktok' as const] };
    expect(composerProblem({ ...tt, tiktokInfoLoaded: false })).toMatch(/Loading/);
    expect(composerProblem(tt)).toMatch(/who can see/);
    expect(composerProblem({ ...tt, tiktokPrivacy: 'PUBLIC_TO_EVERYONE', brandedOn: true })).toMatch(/your brand or a third party/);
    expect(composerProblem({ ...tt, tiktokPrivacy: 'PUBLIC_TO_EVERYONE', tiktokMaxSec: 20 })).toMatch(/up to 20 seconds/);
    expect(composerProblem({ ...ready, platforms: ['instagram'], durationSec: 2 })).toMatch(/3 seconds to 15 minutes/);
    expect(composerProblem({ ...ready, scheduledIso: new Date(NOW - 60e3).toISOString() })).toMatch(/passed/);
    expect(composerProblem({ ...ready, scheduledIso: new Date(NOW + 61 * 86400e3).toISOString() })).toMatch(/60 days/);
    expect(composerProblem({ ...ready, when: 'now', scheduledIso: null })).toBeNull();
  });

  it('uses the tightest caption limit and plain reasons for accounts that cannot post', () => {
    expect(captionLimit(['youtube'], LIMITS)).toBe(5000);
    expect(captionLimit(['youtube', 'tiktok'], LIMITS)).toBe(2200);
    expect(cannotPostReason(account('a'))).toBeNull();
    expect(cannotPostReason(account('a', { canPost: false, reason: 'not_available' }))).toMatch(/coming soon/);
    expect(cannotPostReason(account('a', { canPost: false, reason: 'needs_permission' }))).toMatch(/permission/);
  });

  it('suggests the next quarter hour an hour out, and round-trips local times', () => {
    expect(defaultScheduleTime(new Date(NOW))).toBe('2026-11-29T11:15');
    const local = toLocalInput(new Date(NOW));
    expect(local).toBe('2026-11-29T10:07');
    expect(Date.parse(localInputToIso(local)!)).toBe(NOW);
    expect(localInputToIso('')).toBeNull();
  });
});

describe('scheduled posts list', () => {
  it('groups upcoming posts by day and keeps past ones newest first', () => {
    const { days, past } = splitPosts([
      post('later', { scheduledAt: new Date(NOW + 2 * 86400e3).toISOString() }),
      post('soon'),
      post('done', { status: 'published', publishedAt: new Date(NOW - 3600e3).toISOString() }),
      post('old', { status: 'failed', scheduledAt: new Date(NOW - 86400e3).toISOString() }),
    ]);
    expect(days.map((d) => d.posts.map((p) => p.id))).toEqual([['soon'], ['later']]);
    expect(past.map((p) => p.id)).toEqual(['done', 'old']);
  });

  it('shows each post with its account, status and the right actions', () => {
    const html = renderToStaticMarkup(
      <ScheduledPosts
        posts={[post('s'), post('p', { status: 'published', publishedAt: new Date(NOW).toISOString(), url: 'https://www.tiktok.com/@sam/video/1' }), post('f', { status: 'failed', error: 'TikTok could not post the video' })]}
        accounts={[account('a')]}
        onChanged={() => {}}
        onError={() => {}}
        onNew={null}
      />
    );
    expect(html).toContain('TikTok @sam');
    expect(html).toContain('Scheduled');
    expect(html).toContain('Change time');
    expect(html).toContain('View post');
    expect(html).toContain('href="https://www.tiktok.com/@sam/video/1"');
    expect(html).toContain('TikTok could not post the video');
    expect(html).toContain('Retry');
    expect(renderToStaticMarkup(<ScheduledPosts posts={[]} accounts={[]} onChanged={() => {}} onError={() => {}} onNew={() => {}} />)).toContain('Nothing scheduled yet');
  });
});
