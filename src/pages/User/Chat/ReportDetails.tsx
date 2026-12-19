import { ChevronDown } from 'lucide-react';
import type { Video, FeatureEntry } from '@/api/video';
import { LockedProFeatureSection } from '@/components/AnalysisReport/LockedSection';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { useSubscription } from '@/redux/hooks/use-subscription';

const features = [
    ['hook', 'Hook'],
    ['pacing', 'Pacing and rhythm'],
    ['audio', 'Audio'],
    ['caption', 'Caption clarity'],
    ['viewsPredictor', 'Views predictor'],
] as const;

function PlainList({ label, items }: { label: string; items?: string[] }) {
    const entries = items?.filter(Boolean);
    if (!entries?.length) return null;
    return (
        <div>
            <p className="app-label mb-1">{label}</p>
            <ul className="list-disc space-y-1 pl-5 marker:text-fg-subtle">
                {entries.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
        </div>
    );
}

function Detail({ title, feature, score, advanced, open }: {
    title: string;
    feature?: FeatureEntry | null;
    score?: number | null;
    advanced?: boolean;
    open?: boolean;
}) {
    return (
        <details className="group border-t border-line" open={open}>
            <summary className="app-row flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                <span className="mr-auto">{title}</span>
                {score != null && <ScoreLabel score={score} />}
                <ChevronDown aria-hidden className="text-fg-muted group-open:rotate-180" />
            </summary>
            <div className="app-reading space-y-3 pb-4">
                <p>{feature?.feedback || 'No analysis yet'}</p>
                {advanced && feature && (
                    <>
                        {feature.rating && <p className="app-label">Rating: {feature.rating}</p>}
                        {feature.psychologicalProfile && <p><span className="app-label block">Psychological strategy</span>{feature.psychologicalProfile}</p>}
                        <PlainList label="Emotional triggers" items={feature.emotionalTriggers} />
                        <PlainList label="Retention drivers" items={feature.retentionDrivers} />
                        {feature.weakestMoment && <p><span className="app-label block">Weakest moment</span>{feature.weakestMoment}</p>}
                    </>
                )}
                <PlainList label="How to fix it" items={feature?.suggestions} />
            </div>
        </details>
    );
}

export function ReportDetails({ analysis }: { analysis: Video['analysis'] }) {
    const { plan, status } = useSubscription();
    const advanced = analysis?.features?.advanced;
    return (
        <>
            {features.map(([key, title]) => (
                <Detail key={key} title={title} feature={analysis?.features?.[key]} score={analysis?.scores?.[key]} open={key === 'hook'} />
            ))}
            {status === 'loading' && plan == null ? (
                <p role="status" className="py-3 text-fg-muted">Loading advanced analytics…</p>
            ) : plan === 'pro' || plan === 'enterprise' ? (
                <Detail title="Advanced analytics" feature={advanced} score={advanced?.score} advanced open />
            ) : (
                <LockedProFeatureSection featureId="advanced_analytics" title="Advanced analytics"
                    description="See the psychological strategy, emotional triggers, retention drivers, weakest moment and suggestions for your video." />
            )}
        </>
    );
}
