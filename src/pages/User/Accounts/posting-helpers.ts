import type { AccountPlatform } from '@/api/accounts';
import type { PostingAccount, PostStatus, ScheduledPost, TikTokPrivacy } from '@/api/posting';

export const PLATFORM_NAME: Record<AccountPlatform, string> = { tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram' };

/** TikTok's own words for its privacy levels (its posting guidelines ask apps to use them). */
export const TIKTOK_PRIVACY_LABEL: Record<TikTokPrivacy, string> = {
  PUBLIC_TO_EVERYONE: 'Everyone',
  MUTUAL_FOLLOW_FRIENDS: 'Friends',
  FOLLOWER_OF_CREATOR: 'Followers',
  SELF_ONLY: 'Only me',
};

export const STATUS_META: Record<PostStatus, { text: string; tone: 'muted' | 'warning' | 'success' | 'danger' }> = {
  scheduled: { text: 'Scheduled', tone: 'muted' },
  publishing: { text: 'Posting', tone: 'warning' },
  processing: { text: 'Processing', tone: 'warning' },
  published: { text: 'Posted', tone: 'success' },
  failed: { text: 'Failed', tone: 'danger' },
  cancelled: { text: 'Cancelled', tone: 'muted' },
};

export const accountLabel = (a: Pick<PostingAccount, 'platform' | 'handle' | 'displayName'>) =>
  `${PLATFORM_NAME[a.platform]}${a.handle ? ` @${a.handle.replace(/^@/, '')}` : a.displayName ? ` · ${a.displayName}` : ''}`;

/** Why an account cannot post, in plain words. */
export const cannotPostReason = (a: PostingAccount): string | null => {
  if (a.canPost) return null;
  if (a.reason === 'not_available') return `Posting to ${PLATFORM_NAME[a.platform]} is coming soon.`;
  if (a.reason === 'reconnect') return 'Reconnect this account first.';
  return 'Reconnect to give Vireact permission to post.';
};

/** The tightest caption limit among the chosen platforms. */
export const captionLimit = (platforms: AccountPlatform[], limits: Record<AccountPlatform, number>) =>
  platforms.length ? Math.min(...platforms.map((p) => limits[p] ?? 2200)) : 2200;

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DDTHH:mm" in local time, for <input type="datetime-local">. */
export const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** A sensible first suggestion: the next quarter hour at least an hour from now. */
export const defaultScheduleTime = (now = new Date()) => {
  const d = new Date(now.getTime() + 60 * 60 * 1000);
  d.setSeconds(0, 0);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15);
  return toLocalInput(d);
};

/** Local datetime-local value -> ISO string (null when empty or invalid). */
export const localInputToIso = (value: string): string | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

export const timeZoneName = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'your time zone';
  }
};

export interface ComposerState {
  hasMedia: boolean;
  uploading: boolean;
  accountIds: string[];
  platforms: AccountPlatform[];
  caption: string;
  captionMax: number;
  tiktokPrivacy: TikTokPrivacy | '';
  tiktokInfoLoaded: boolean;
  brandedOn: boolean;
  brandChoice: boolean;
  when: 'now' | 'later';
  scheduledIso: string | null;
  durationSec: number | null;
  tiktokMaxSec: number | null;
  now?: number;
  maxAheadDays: number;
}

/** What still blocks posting, as one short sentence, or null when it can go. */
export function composerProblem(s: ComposerState): string | null {
  if (s.uploading) return 'Wait for the video to finish uploading.';
  if (!s.hasMedia) return 'Choose a video.';
  if (s.accountIds.length === 0) return 'Choose at least one account.';
  if (s.caption.length > s.captionMax) return `Shorten the caption to ${s.captionMax} characters.`;
  if (s.platforms.includes('tiktok')) {
    if (!s.tiktokInfoLoaded) return 'Loading your TikTok settings.';
    if (!s.tiktokPrivacy) return 'Choose who can see the TikTok post.';
    if (s.brandedOn && !s.brandChoice) return 'Say whether the TikTok post promotes your brand or a third party.';
    if (s.tiktokMaxSec && s.durationSec && s.durationSec > s.tiktokMaxSec) return `This TikTok account can post videos up to ${Math.floor(s.tiktokMaxSec)} seconds.`;
  }
  if (s.platforms.includes('instagram') && s.durationSec != null && (s.durationSec < 3 || s.durationSec > 900)) return 'Instagram Reels must be 3 seconds to 15 minutes long.';
  if (s.when === 'later') {
    const now = s.now ?? Date.now();
    if (!s.scheduledIso) return 'Pick a date and time.';
    const t = Date.parse(s.scheduledIso);
    if (t < now) return 'That time has passed.';
    if (t > now + s.maxAheadDays * 86_400_000) return `Schedule up to ${s.maxAheadDays} days ahead.`;
  }
  return null;
}

/** Upcoming posts by day (soonest first), and past posts (newest first). */
export function splitPosts(posts: ScheduledPost[]) {
  const open = new Set<PostStatus>(['scheduled', 'publishing', 'processing']);
  const upcoming = posts.filter((p) => open.has(p.status)).sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  const past = posts.filter((p) => !open.has(p.status)).sort((a, b) => Date.parse(b.publishedAt ?? b.scheduledAt) - Date.parse(a.publishedAt ?? a.scheduledAt));
  const days: { day: string; posts: ScheduledPost[] }[] = [];
  for (const p of upcoming) {
    const day = new Date(p.scheduledAt).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const last = days[days.length - 1];
    if (last?.day === day) last.posts.push(p);
    else days.push({ day, posts: [p] });
  }
  return { days, past };
}

/** Reads a local video file's length in seconds (null when the browser cannot tell). */
export const readVideoDuration = (file: File): Promise<number | null> =>
  new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.preload = 'metadata';
      const done = (d: number | null) => {
        URL.revokeObjectURL(url);
        resolve(d);
      };
      v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
      v.onerror = () => done(null);
      setTimeout(() => done(null), 8000);
      v.src = url;
    } catch {
      resolve(null);
    }
  });
