import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';
import type { Video } from '@/api/video';
import ActualViewsCard from '@/components/domain/ActualViews';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { formatViews } from './report-format';

export function Predictions({ video }: { video: Video }) {
    const retentionChartData = useMemo(() => {
        const curve = video?.retentionCurve ?? [];
        const bucketSeconds = 5;
        return curve.map((v, i) => ({
            t: i === 0 ? '0s' : i === curve.length - 1 ? `${curve.length * bucketSeconds}s` : '',
            v,
        }));
    }, [video?.retentionCurve]);

    const retentionAvgPct =
        video?.retentionCurve && video.retentionCurve.length > 0
            ? Math.round(
                  video.retentionCurve.reduce((a, b) => a + b, 0) / video.retentionCurve.length
              )
            : null;

    /** A 0-1 chance as "12%", or "under 1%" for tiny ones. */
    function formatChance(p: number | null | undefined): string {
        if (p === null || p === undefined || !Number.isFinite(p)) return '—';
        if (p < 0.01) return 'under 1%';
        return `${Math.round(p * 100)}%`;
    }

    const dto = video.analysis;
    const pv = dto?.predictedViews;
    const predsAllNull = pv?.low == null && pv?.expected == null && pv?.high == null;
    const PLATFORM_NAMES: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', facebook: 'Facebook', other: 'your platform' };
    // "Tuned with N real results": the backend's learning loop adjusted this prediction.
    const learnedNote = pv?.learnedFrom ? ` Tuned with ${pv.learnedFrom.toLocaleString()} real ${pv.learnedFrom === 1 ? 'result' : 'results'} creators reported.` : '';
    const listWords = (items: string[]) =>
        items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
    const driverNote = [
        pv?.boosts?.length ? `Lifted by ${listWords(pv.boosts)}.` : '',
        pv?.drags?.length ? `Held back by ${listWords(pv.drags)}.` : '',
    ].filter(Boolean).join(' ');
    const predictionBasis = (() => {
        const followers = pv?.followers != null ? pv.followers.toLocaleString() : null;
        const where = pv?.platform ? ` on ${PLATFORM_NAMES[pv.platform] ?? pv.platform}` : '';
        const base = pv?.baseline;
        const top = pv?.scorePercentile != null && pv.scorePercentile >= 50 ? ` This video scores better than ${pv.scorePercentile}% of videos analyzed.` : '';
        if (base) {
            const usual = formatViews(base.views);
            const source = {
                connected: `the median of your last ${base.posts} posts${where}`,
                usual: 'the usual views you gave us',
                history: `the real views you logged for ${base.posts} earlier videos`,
                followers: `a typical post for ${followers ?? 'your'} followers${where}`,
                default: 'a typical small account',
            }[base.source];
            const tip = base.source === 'default' || base.source === 'followers'
                ? ' Add your usual views per video on your next upload for a range that fits you.'
                : '';
            return `Built on your usual of about ${usual} views (${source}), then how this video compares.${top}${learnedNote}${tip}`;
        }
        if (pv?.method === 'dataset' && followers) {
            return `Based on ${pv.comparables ?? 0} similar videos with real results, scaled to your ${followers} followers${where}.${learnedNote}`;
        }
        if (pv?.method === 'followers' && followers) {
            return learnedNote
                ? `Estimate for ${followers} followers${where}.${learnedNote}`
                : `Estimate for ${followers} followers${where}. It gets more accurate as creators report real results.`;
        }
        return `Estimate for a typical account.${learnedNote} Add your follower count on your next upload for a range that fits you.`;
    })();
    const predictionHint = driverNote ? `${driverNote} ${predictionBasis}` : predictionBasis;

    return (
        <>
            <dl className="tabular flex flex-wrap gap-x-8 gap-y-2">
                <div>
                    <dt className="app-label">Estimated range</dt>
                    <dd>{predsAllNull ? 'Run views analysis for an estimate' : `${formatViews(pv?.low)} – ${formatViews(pv?.high)} views`}</dd>
                </div>
                <div><dt className="app-label">Expected views</dt><dd>{formatViews(pv?.expected)}</dd></div>
                <div><dt className="app-label">Average retention</dt><dd>{retentionAvgPct == null ? '—' : `${retentionAvgPct}%`}</dd></div>
            </dl>
            {retentionChartData.length > 0 && (
                <div className="mt-2">
                    <ResponsiveContainer width="100%" height={64}>
                        <LineChart data={retentionChartData}>
                            <Line type="monotone" dataKey="v" stroke="var(--app-chart-2)" strokeWidth={2} dot={false} isAnimationActive={false} />
                            <Tooltip contentStyle={{ background: 'var(--app-surface)', border: '1px solid var(--app-border-control)', fontSize: 12 }}
                                formatter={(v: number | undefined) => [v != null ? `${v}%` : '', 'Retention']} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
            {!predsAllNull && <p className="my-3 text-fg-muted">{predictionHint}</p>}
            {pv?.chances ? (
                <>
                    <h3 className="mt-3">Breakout chances</h3>
                    <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
                        {([
                            ['5× your usual', pv.chances.fiveTimesUsual],
                            ['10K+ views', pv.chances.over10k],
                            ['100K+ views', pv.chances.over100k],
                        ] as const).map(([label, value]) => (
                            <div key={label}><dt className="app-label">{label}</dt><dd className="tabular">{formatChance(value)}</dd></div>
                        ))}
                    </dl>
                    <p className="mt-1 text-xs text-fg-muted">Most posts land near your usual; a few break out.</p>
                </>
            ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="app-label">Views predictor score</span>
                    {dto?.scores?.viewsPredictor != null && <ScoreLabel score={dto.scores.viewsPredictor} />}
                    <span className="text-fg-muted">{dto?.features?.viewsPredictor?.rating
                        ? `Tier: ${dto.features.viewsPredictor.rating}` : 'Run views predictor in upload options'}</span>
                </div>
            )}
            <ActualViewsCard videoId={video._id} initialViews={dto?.actualViews ?? null} />
        </>
    );
}
