import type { ReactNode, Ref } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { Video } from '@/api/video';
import type { FrameFeedback, ScriptRewrite } from '@/types/video-feedback';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { PlanLocksNotice } from '@/components/AnalysisReport/PlanLocksNotice';
import FeedbackFixCard, { ScriptRewriteCard } from '@/components/domain/FeedbackFixCard';
import SeekableVideoPlayer, { type SeekableVideoPlayerHandle } from '@/components/domain/SeekableVideoPlayer';
import { useSubscription } from '@/redux/hooks/use-subscription';
import { scoreWord } from '@/lib/video-file';
import { byImpact, formatViews, type REPORT_SECTIONS } from './report-format';
import { ReportDetails } from './ReportDetails';
import { Predictions } from './Predictions';
import { VideoHistory } from './VideoHistory';

function Section({ id, title, children }: {
    id: typeof REPORT_SECTIONS[number][0];
    title: string;
    children: ReactNode;
}) {
    return (
        <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`}
            className="min-w-0 scroll-mt-3 border-t border-line py-4 first:border-0 first:pt-0">
            <h2 id={`${id}-title`} className="mb-3">{title}</h2>
            {children}
        </section>
    );
}

function ScoreBar({ label, value, rate = false }: { label: string; value?: number | null; rate?: boolean }) {
    return (
        <div className="flex min-h-7 items-center gap-3">
            <dt className="w-24 shrink-0 text-fg-muted">{label}</dt>
            <dd className="flex flex-1 items-center gap-2">
                {value == null ? <span className="app-label ml-auto">Not analyzed</span> : (
                    <>
                        <span aria-hidden className="h-1 flex-1 bg-control">
                            <span className="block h-full bg-fg-muted" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
                        </span>
                        <span className="tabular min-w-7 text-right" title={rate ? 'Lower is better' : scoreWord(Math.round(value))}>
                            {value}{rate ? '%' : <span className="sr-only">, {scoreWord(Math.round(value))}</span>}
                        </span>
                    </>
                )}
            </dd>
        </div>
    );
}

type Props = {
    video: Video;
    feedback: FrameFeedback[];
    rewrites: ScriptRewrite[];
    cited: string[];
    playerRef: Ref<SeekableVideoPlayerHandle>;
    onSeek?: (seconds: number) => void;
    onRenamed: (title: string | null) => void;
};

export function Report({ video, feedback, rewrites, cited, playerRef, onSeek, onRenamed }: Props) {
    const { plan } = useSubscription();
    const dto = video.analysis;
    const scores = dto?.scores;
    const areas = [
        { label: 'Hook', value: scores?.hook },
        { label: 'Pacing', value: scores?.pacing },
        { label: 'Audio', value: scores?.audio },
        { label: 'Captions', value: scores?.caption },
    ];
    const ranked = areas.filter(a => a.value != null).sort((a, b) => Number(a.value) - Number(b.value));
    const fixes = byImpact(feedback);
    const first = fixes[0];
    return (
        <div className="grid min-w-0 grid-cols-1 items-start gap-x-7 px-3 py-4 [overflow-wrap:anywhere] md:px-6 lg:grid-cols-[minmax(16rem,30%)_minmax(0,1fr)]">
            <aside className="min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto lg:pr-1">
                <Section id="report-video" title="Video">
                    {video.streamUrl ? (
                        <SeekableVideoPlayer ref={playerRef} streamUrl={video.streamUrl} poster={video.thumbnailUrl} />
                    ) : <p className="text-fg-muted">Playback isn’t available for this video.</p>}
                </Section>
                <Section id="report-scores" title="Score breakdown">
                    <dl>
                        {areas.map(area => <ScoreBar key={area.label} {...area} />)}
                        <ScoreBar label="Swipe rate" rate value={dto?.hookSwipeRate && dto.hookSwipeRate > 0 ? dto.hookSwipeRate : null} />
                        {plan === 'free' || plan === 'premium' ? (
                            <div className="flex min-h-7 items-center justify-between gap-2 text-fg-muted">
                                <dt>Advanced</dt>
                                <dd><Link to="/subscription-plans" className="inline-flex items-center gap-1 text-xs hover:underline"><Lock aria-hidden />Pro plan only</Link></dd>
                            </div>
                        ) : <ScoreBar label="Advanced" value={scores?.advanced} />}
                    </dl>
                </Section>
            </aside>
            <div className="min-w-0">
                <Section id="report-overview" title="Overview">
                    <dl className="app-panel grid grid-cols-2 items-start gap-4 p-4 xl:grid-cols-[auto_minmax(0,1fr)_auto]">
                        <div>
                            <dt className="app-label">Virality score</dt>
                            <dd className="mt-1">
                                {video.viralityScore == null ? 'Not scored' : <ScoreLabel score={video.viralityScore} className="app-number" />}
                            </dd>
                        </div>
                        <div className="col-span-2 row-start-2 xl:col-span-1 xl:col-start-2 xl:row-start-1">
                            <dt className="app-label">First fix{first?.isLegacy ? ' · Directional' : ''}</dt>
                            <dd className="mt-1">
                                {first ? (
                                    <button type="button" className="text-left hover:underline"
                                        onClick={() => document.getElementById(`feedback-${first.id}`)?.scrollIntoView({ block: 'start' })}>
                                        {first.fix?.after || first.issue || first.observed}
                                    </button>
                                ) : ranked.length ? `Start with ${ranked[0].label.toLowerCase()} (${ranked[0].value}).` : 'See detailed analysis.'}
                            </dd>
                            {ranked.length > 1 && <dd className="app-label mt-1">Highest score: {ranked.at(-1)?.label}</dd>}
                        </div>
                        <div>
                            <dt className="app-label">Expected views</dt>
                            <dd className="app-number mt-1">{formatViews(dto?.predictedViews?.expected)}</dd>
                        </div>
                    </dl>
                </Section>
                <Section id="report-moments" title="Fixes by impact">
                    {fixes.length ? fixes.map(item => (
                        <FeedbackFixCard key={item.id} item={item} onSeek={onSeek} isHighlighted={cited.includes(item.id)} />
                    )) : <p className="text-fg-muted">No frame-level feedback available for this video.</p>}
                </Section>
                <Section id="report-predictions" title="Predictions"><Predictions video={video} /></Section>
                <Section id="report-rewrites" title="Script rewrites">
                    {rewrites.length ? rewrites.map(rewrite => (
                        <ScriptRewriteCard key={rewrite.lineId} rewrite={rewrite} onSeek={onSeek} isHighlighted={cited.includes(rewrite.lineId)} />
                    )) : <p className="text-fg-muted">No line rewrites available for this video.</p>}
                </Section>
                <Section id="report-details" title="Detailed analysis">
                    <ReportDetails analysis={dto} />
                    <PlanLocksNotice />
                </Section>
                <Section id="report-history" title="History and details">
                    <VideoHistory video={video} onRenamed={onRenamed} />
                </Section>
            </div>
        </div>
    );
}
