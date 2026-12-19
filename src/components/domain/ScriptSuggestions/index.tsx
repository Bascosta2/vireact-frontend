import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Loader2, Lock, RefreshCw } from 'lucide-react';
import {
    generateScriptSuggestions,
    getScriptSuggestions,
    type ScriptOption,
    type ScriptSuggestions as ScriptSuggestionsData,
} from '@/api/video';
import { useSubscription } from '@/redux/hooks/use-subscription';
import { TRIAL_PATH } from '@/lib/plan-limits';
import { ScriptTable } from './ScriptTable';

const clock = (seconds: number) => {
    const s = Math.max(0, Math.round(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const errorMessage = (err: unknown, fallback: string) => {
    const e = err as { response?: { data?: { message?: string } } };
    return e?.response?.data?.message || fallback;
};

/** Plain-text version of one script, for pasting into notes or a teleprompter. */
const scriptToText = (option: ScriptOption) =>
    [
        `${option.title}`,
        option.hookLine ? `Hook: ${option.hookLine}` : '',
        '',
        ...option.beats.map((beat) =>
            [
                `${clock(beat.tStart)}-${clock(beat.tEnd)}`,
                beat.say ? `  Say: ${beat.say}` : '',
                beat.onScreenText ? `  On screen: ${beat.onScreenText}` : '',
                beat.visual ? `  Show: ${beat.visual}` : '',
            ]
                .filter(Boolean)
                .join('\n')
        ),
        '',
        option.cta ? `Ending: ${option.cta}` : '',
    ]
        .filter((line, index, all) => line !== '' || (all[index - 1] ?? '') !== '')
        .join('\n')
        .trim();

type Status = 'loading' | 'generating' | 'ready' | 'error';

const PLAN_NAMES: Record<string, string> = { free: 'Free', premium: 'Premium', pro: 'Pro', enterprise: 'Enterprise' };

/** A script the creator's plan does not open: the idea name, a lock, and the way to get it. */
function LockedScript({ option, plan }: { option: ScriptOption; plan: string }) {
    const { trialEligible, trialDays } = useSubscription();
    const needs = option.requiredPlan === 'pro' ? 'Pro' : 'Premium';
    return (
        <article className="space-y-3 border-t border-line pt-4" aria-label={`Locked script: ${option.title}`} data-testid="locked-script">
            <p className="flex items-center gap-2 text-fg-muted">
                <Lock aria-hidden />
                This full script is on the {needs} plan{needs === 'Premium' ? ' and above' : ''}. You are on {PLAN_NAMES[plan] ?? 'Free'}.
            </p>
            <Link to={trialEligible ? TRIAL_PATH : '/subscription-plans'}
                className="app-primary inline-flex min-h-8 items-center rounded px-3 font-medium">
                {trialEligible ? `Unlock with a ${trialDays}-day free trial` : `Upgrade to ${needs} for access`}
            </Link>
        </article>
    );
}

/**
 * Scripts: ten script ideas fitted to the video's length, written on first open and cached by the
 * backend. Every idea name is shown; the full script opens for as many as the plan includes, and the
 * rest show a lock with the way to upgrade.
 */
export function ScriptSuggestions({ videoId, onSeek }: { videoId: string; onSeek?: (seconds: number) => void }) {
    const [data, setData] = useState<ScriptSuggestionsData | null>(null);
    const [status, setStatus] = useState<Status>('loading');
    const [error, setError] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const generate = useCallback(
        async (regenerate: boolean) => {
            setStatus('generating');
            setError(null);
            try {
                const next = await generateScriptSuggestions(videoId, regenerate);
                setData(next);
                setSelectedId(next.options[0]?.id ?? null);
                setStatus('ready');
            } catch (err) {
                // 409 = another request (e.g. the tab was reopened) is already writing them: wait for that result.
                if ((err as { response?: { status?: number } })?.response?.status === 409) {
                    for (let attempt = 0; attempt < 10; attempt++) {
                        await new Promise((resolve) => setTimeout(resolve, 4000));
                        try {
                            const pending = await getScriptSuggestions(videoId);
                            if (pending.options.length > 0) {
                                setData(pending);
                                setSelectedId(pending.options[0].id);
                                setStatus('ready');
                                return;
                            }
                        } catch {
                            // keep waiting
                        }
                    }
                }
                setError(errorMessage(err, 'We could not write scripts right now. Try again in a moment.'));
                setStatus(data && data.options.length > 0 ? 'ready' : 'error');
            }
        },
        [videoId, data]
    );

    const load = useCallback(async () => {
        setStatus('loading');
        setError(null);
        try {
            const existing = await getScriptSuggestions(videoId);
            // An older four-script set is rewritten as ten ideas (the backend does not count it as a refresh).
            if (existing.options.length > 0 && !existing.needsRefresh) {
                setData(existing);
                setSelectedId(existing.options[0].id);
                setStatus('ready');
                return;
            }
        } catch {
            // Fall through to generating; that call reports its own error.
        }
        await generate(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [videoId]);

    useEffect(() => {
        void load();
        return () => clearTimeout(copiedTimer.current);
    }, [load]);

    const selected = data?.options.find((o) => o.id === selectedId) ?? data?.options[0] ?? null;

    const copy = async () => {
        if (!selected) return;
        try {
            await navigator.clipboard.writeText(scriptToText(selected));
            setCopied(true);
            clearTimeout(copiedTimer.current);
            copiedTimer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            setError('Copy failed. Select the text and copy it manually.');
        }
    };

    if (status === 'loading' || (status === 'generating' && !data?.options.length)) {
        return (
            <div className="app-panel p-6" role="status" aria-live="polite">
                <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 text-fg-muted motion-safe:animate-spin" aria-hidden />
                    <p className="text-sm font-medium text-fg">
                        {status === 'loading' ? 'Loading your scripts' : 'Writing 10 script ideas fitted to your video'}
                    </p>
                </div>
                {status === 'generating' && (
                    <p className="mt-2 text-sm text-fg-muted">This takes about a minute. Each script is timed to your video's length. You can leave this tab and come back.</p>
                )}
            </div>
        );
    }

    if (status === 'error' || !selected || !data) {
        return (
            <div className="app-panel p-6" role="alert">
                <p className="text-sm font-medium text-fg">{error || 'No scripts yet.'}</p>
                <button
                    type="button"
                    onClick={() => void generate(false)}
                    className="app-focus app-primary mt-4 inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold"
                >
                    <RefreshCw className="h-4 w-4" aria-hidden />
                    Try again
                </button>
            </div>
        );
    }

    const busy = status === 'generating';
    const total = data.options.length;
    const openCount = data.options.filter((o) => !o.locked).length;
    const planKey = data.access?.plan ?? 'free';

    const selectOption = (id: string) => {
        setCopied(false);
        setSelectedId(id);
    };

    return (
        <div className="grid min-w-0 items-start gap-5 [overflow-wrap:anywhere] lg:grid-cols-[minmax(12rem,23%)_minmax(0,1fr)]">
            <aside className="min-w-0 space-y-3 lg:border-r lg:border-line lg:pr-4">
                <div>
                    <h2>{total} script ideas</h2>
                    {data.targetSeconds != null && <p className="app-label mt-1">Timed to {data.targetSeconds} seconds</p>}
                    {openCount < total && (
                        <p className="app-label mt-1">{openCount} of {total} full scripts are open on your {PLAN_NAMES[planKey] ?? 'Free'} plan.</p>
                    )}
                </div>
                <select className="app-input w-full min-w-0 lg:hidden" aria-label="Choose a script"
                    value={selected.id} onChange={event => selectOption(event.target.value)}>
                    {data.options.map(option => <option key={option.id} value={option.id}>{option.title}{option.locked ? ' · Locked' : ''}</option>)}
                </select>
                <div className="hidden lg:block">
                    {data.options.map(option => (
                        <button key={option.id} type="button" aria-pressed={option.id === selected.id}
                            onClick={() => selectOption(option.id)} aria-label={option.locked ? `${option.title}, locked` : undefined}
                            className="app-row flex w-full items-center justify-between gap-2 px-2 py-2 text-left text-fg-muted aria-pressed:bg-surface-raised aria-pressed:font-semibold aria-pressed:text-fg">
                            {option.title}
                            {option.locked && <Lock aria-hidden />}
                        </button>
                    ))}
                </div>
                <button type="button" onClick={() => void generate(true)} disabled={busy || data.regenerationsLeft <= 0}
                    title={data.regenerationsLeft <= 0 ? 'No refreshes left for this video' : undefined}
                    className="app-quiet inline-flex min-h-8 items-center gap-2 px-2 disabled:opacity-50">
                    <RefreshCw className={busy ? 'motion-safe:animate-spin' : ''} aria-hidden />
                    {busy ? 'Writing' : `New options (${data.regenerationsLeft} left)`}
                </button>
            </aside>
            <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="min-w-0">{selected.title}</h2>
                    <button type="button" onClick={() => void copy()} disabled={!!selected.locked}
                        className="app-quiet inline-flex min-h-8 shrink-0 items-center gap-2 px-3 disabled:opacity-50">
                        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                        {copied ? 'Copied' : 'Copy script'}
                    </button>
                </div>
                {error && <p role="alert" className="text-danger">{error}</p>}
                {selected.locked ? <LockedScript option={selected} plan={planKey} /> : (
                    <article aria-label={`Script: ${selected.title}`} className="min-w-0 space-y-4">
                        {selected.angle && <p className="text-fg-muted">{selected.angle}</p>}
                        {selected.hookLine && (
                            <div>
                                <p className="app-label">Hook, first 2 seconds</p>
                                <p className="app-reading">{selected.hookLine}</p>
                            </div>
                        )}
                        <ScriptTable beats={selected.beats} onSeek={onSeek} />
                        {selected.cta && <p className="app-reading border-t border-line pt-3"><span className="app-label block">End with</span>{selected.cta}</p>}
                        {selected.whyItWorks && <p className="text-fg-muted">{selected.whyItWorks}</p>}
                    </article>
                )}
            </div>
        </div>
    );
}

export default ScriptSuggestions;
