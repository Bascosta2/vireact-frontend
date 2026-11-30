import { useState } from 'react';
import { CalendarClock, Clapperboard, ExternalLink, Film, Loader2, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/app/Button';
import { EmptyState } from '@/components/app/EmptyState';
import { cancelScheduledPost, retryScheduledPost, updateScheduledPost, type PostingAccount, type ScheduledPost } from '@/api/posting';
import { apiErrorMessage } from '@/api/analytics';
import { cn } from '@/lib/utils';
import { PLATFORM_NAME, STATUS_META, accountLabel, localInputToIso, splitPosts, toLocalInput } from './posting-helpers';

const TONE = {
  muted: 'border-line text-fg-muted',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  success: 'border-success/40 bg-success/10 text-success',
  danger: 'border-danger/40 bg-danger/10 text-danger',
} as const;

const PLATFORM_DOT: Record<ScheduledPost['platform'], string> = { tiktok: 'bg-[#25F4EE]', youtube: 'bg-[#FF0033]', instagram: 'bg-[#E1306C]' };

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function PostRow({ post, account, onChanged, onError }: { post: ScheduledPost; account: PostingAccount | undefined; onChanged: () => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(() => toLocalInput(new Date(post.scheduledAt)));
  const meta = STATUS_META[post.status];
  const working = post.status === 'publishing' || post.status === 'processing';

  const act = async (what: string, fn: () => Promise<unknown>) => {
    setBusy(what);
    try {
      await fn();
      onChanged();
    } catch (err) {
      onError(apiErrorMessage(err, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 gap-3">
        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-fg-muted" aria-hidden="true">
          {post.media.source === 'render' ? <Clapperboard className="h-4 w-4" /> : <Film className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-fg">
              <span className={cn('h-2 w-2 rounded-full', PLATFORM_DOT[post.platform])} aria-hidden="true" />
              {account ? accountLabel(account) : PLATFORM_NAME[post.platform]}
            </span>
            <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', TONE[meta.tone])}>
              {working && <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />}
              {meta.text}
            </span>
            <span className="tabular text-xs text-fg-muted">
              {post.status === 'published' && post.publishedAt ? `Posted ${dateTime(post.publishedAt)}` : post.status === 'scheduled' ? time(post.scheduledAt) : dateTime(post.scheduledAt)}
            </span>
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted [overflow-wrap:anywhere]">
            {post.title ? <span className="text-fg">{post.title} · </span> : null}
            {post.caption || <span className="italic text-fg-subtle">No caption</span>}
          </p>
          {post.media.fileName && <p className="mt-0.5 truncate text-xs text-fg-subtle">{post.media.fileName}</p>}
          {post.error && post.status !== 'published' && <p className="mt-1 text-xs text-danger">{post.error}</p>}
          {post.note && <p className="mt-1 text-xs text-fg-muted">{post.note}</p>}
          {editing && (
            <form
              className="mt-2 flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const iso = localInputToIso(value);
                if (!iso) return;
                void act('time', () => updateScheduledPost(post.id, { scheduledAt: iso })).then(() => setEditing(false));
              }}
            >
              <label className="sr-only" htmlFor={`when-${post.id}`}>
                New time
              </label>
              <input id={`when-${post.id}`} type="datetime-local" value={value} min={toLocalInput(new Date())} onChange={(e) => setValue(e.target.value)} className="app-focus h-9 rounded-lg border border-control bg-canvas px-2 text-sm text-fg [color-scheme:dark]" />
              <Button size="sm" type="submit" variant="secondary" disabled={busy !== null}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </form>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
        {post.status === 'published' && post.url && (
          <a href={post.url} target="_blank" rel="noreferrer" className="app-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-control px-3 text-sm text-fg hover:bg-white/5">
            View post
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
        {post.status === 'scheduled' && post.attempts === 0 && !editing && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            Change time
          </Button>
        )}
        {post.status === 'scheduled' && (
          <Button size="sm" variant="ghost" disabled={busy !== null} onClick={() => void act('cancel', () => cancelScheduledPost(post.id))}>
            {busy === 'cancel' ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
            Cancel
          </Button>
        )}
        {post.status === 'failed' && (
          <Button size="sm" variant="secondary" disabled={busy !== null} onClick={() => void act('retry', () => retryScheduledPost(post.id))}>
            {busy === 'retry' ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
            Retry
          </Button>
        )}
      </div>
    </li>
  );
}

/** Upcoming posts grouped by day, then what already went out (or failed). */
export function ScheduledPosts({ posts, accounts, onChanged, onError, onNew }: { posts: ScheduledPost[]; accounts: PostingAccount[]; onChanged: () => void; onError: (m: string) => void; onNew: (() => void) | null }) {
  const { days, past } = splitPosts(posts);
  const byId = new Map(accounts.map((a) => [a.id, a]));
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<CalendarClock className="h-9 w-9" aria-hidden="true" />}
        title="Nothing scheduled yet"
        body="Schedule a video and Vireact posts it to your accounts at the time you pick."
        action={onNew ? <Button onClick={onNew}>New post</Button> : undefined}
      />
    );
  }
  return (
    <div className="space-y-8">
      <section aria-labelledby="upcoming-heading">
        <h3 id="upcoming-heading" className="mb-3 text-base font-semibold text-fg">
          Upcoming <span className="tabular font-normal text-fg-subtle">({days.reduce((n, d) => n + d.posts.length, 0)})</span>
        </h3>
        {days.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-4 text-sm text-fg-muted">No posts waiting.</p>
        ) : (
          <div className="space-y-5">
            {days.map((d) => (
              <div key={d.day}>
                <p className="app-label mb-2">{d.day}</p>
                <ul className="space-y-2">
                  {d.posts.map((p) => (
                    <PostRow key={p.id} post={p} account={byId.get(p.accountId)} onChanged={onChanged} onError={onError} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      {past.length > 0 && (
        <section aria-labelledby="past-heading">
          <h3 id="past-heading" className="mb-3 text-base font-semibold text-fg">
            Posted and past <span className="tabular font-normal text-fg-subtle">({past.length})</span>
          </h3>
          <ul className="space-y-2">
            {past.map((p) => (
              <PostRow key={p.id} post={p} account={byId.get(p.accountId)} onChanged={onChanged} onError={onError} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
