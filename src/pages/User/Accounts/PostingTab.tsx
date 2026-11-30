import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarPlus, Info } from 'lucide-react';
import { Button } from '@/components/app/Button';
import { Skeleton } from '@/components/app/Skeleton';
import { EmptyState } from '@/components/app/EmptyState';
import { useToast } from '@/components/app/Toast';
import { getPosting, type PostingOverview } from '@/api/posting';
import { startConnect } from '@/api/accounts';
import { apiErrorMessage } from '@/api/analytics';
import { track } from '@/lib/analytics';
import { PostComposer } from './PostComposer';
import { ScheduledPosts } from './ScheduledPosts';
import { PLATFORM_NAME } from './posting-helpers';

const REFRESH_MS = 15_000;
const listWords = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** Accounts tab, "Scheduled posts": the composer and every post that is waiting, going out, or done. */
export function PostingTab({ initialProjectId, onConnectAccounts }: { initialProjectId: string | null; onConnectAccounts: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<PostingOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [composing, setComposing] = useState(Boolean(initialProjectId));
  const loadId = useRef(0);

  const load = useCallback(async () => {
    const id = ++loadId.current;
    try {
      const d = await getPosting();
      if (id !== loadId.current) return;
      setData(d);
      setError(null);
    } catch (err) {
      if (id === loadId.current) setError(apiErrorMessage(err, 'Could not load your scheduled posts. Try again.'));
    }
  }, []);

  useEffect(() => {
    track('posting_viewed', {});
    void load();
  }, [load]);

  // While something is going out (or due within a few minutes), keep the list fresh.
  const busy = (data?.posts ?? []).some((p) => p.status === 'publishing' || p.status === 'processing' || (p.status === 'scheduled' && Date.parse(p.scheduledAt) - Date.now() < 5 * 60 * 1000));
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(t);
  }, [busy, load]);

  if (error && !data) {
    return (
      <div role="alert" className="rounded-xl border border-danger/40 bg-surface p-6">
        <p className="text-sm text-fg">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!data) {
    return (
      <div aria-busy="true" aria-label="Loading scheduled posts" className="space-y-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  const postingPlatforms = data.platforms.filter((p) => p.posting);
  const canPostSomewhere = data.accounts.some((a) => a.canPost);
  const needPermission = data.accounts.filter((a) => a.reason === 'needs_permission' || a.reason === 'reconnect').filter((a) => postingPlatforms.some((p) => p.id === a.platform));

  if (data.accounts.length === 0) {
    return (
      <EmptyState
        icon={<CalendarPlus className="h-9 w-9" aria-hidden="true" />}
        title="Connect an account to start posting"
        body="Connect TikTok, YouTube or Instagram, then schedule videos to post themselves."
        action={<Button onClick={onConnectAccounts}>Connect an account</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-fg-muted">
          {postingPlatforms.length === 0
            ? 'Posting is being switched on one platform at a time, as each one approves Vireact. Your schedule will appear here.'
            : `Post to ${listWords(postingPlatforms.map((p) => PLATFORM_NAME[p.id]))} now or at a time you pick. Vireact posts it for you, even when this tab is closed.`}
        </p>
        {!composing && (
          <Button onClick={() => setComposing(true)} disabled={!canPostSomewhere}>
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            New post
          </Button>
        )}
      </div>

      {needPermission.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-3 text-sm text-fg-muted">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">Reconnect to give Vireact permission to post. Your numbers and links stay as they are.</span>
          {needPermission.map((a) => (
            <Button
              key={a.id}
              size="sm"
              variant="secondary"
              onClick={() =>
                void startConnect(a.platform)
                  .then((url) => window.location.assign(url))
                  .catch((err) => toast.show({ message: apiErrorMessage(err, 'Could not start the sign-in. Try again.') }))
              }
            >
              Reconnect {PLATFORM_NAME[a.platform]}
            </Button>
          ))}
        </div>
      )}

      {composing && canPostSomewhere && (
        <PostComposer
          overview={data}
          initialProjectId={initialProjectId}
          onCancel={() => setComposing(false)}
          onDone={(scheduled) => {
            setComposing(false);
            toast.show({ message: scheduled ? 'Scheduled. Vireact will post it at that time.' : 'Posting now. It can take a few minutes to appear.' });
            void load();
          }}
        />
      )}

      <ScheduledPosts
        posts={data.posts}
        accounts={data.accounts}
        onChanged={() => void load()}
        onError={(m) => toast.show({ message: m })}
        onNew={canPostSomewhere && !composing ? () => setComposing(true) : null}
      />
    </div>
  );
}
