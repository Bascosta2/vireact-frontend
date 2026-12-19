import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { ANALYSIS_FEATURES_UI } from '@/data/analysis-features';
import { FEATURES_IDS } from '@/constants';

export type LockedProFeatureSectionProps = {
    featureId: string;
    title: string;
    description: string;
    ctaLabel?: string;
};

const DEFAULT_DESCRIPTION =
    ANALYSIS_FEATURES_UI.find((f) => f.id === FEATURES_IDS.ADVANCED_ANALYTICS)?.description ??
    'Emotional triggers, retention drivers and your weakest moment';

/**
 * Locked preview for Pro-gated report sections. Always shows the title, a real
 * description, and an upgrade path so every user can see what Advanced analytics is.
 */
export function LockedProFeatureSection({
    featureId,
    title,
    description = DEFAULT_DESCRIPTION,
    ctaLabel = 'Unlock on a paid plan',
}: LockedProFeatureSectionProps) {
    return (
        <div
            className="border-t border-line py-3"
            data-feature-locked={featureId}
            data-testid="advanced-analytics-locked"
        >
            <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-medium">{title}</span>
                <span className="app-badge bg-surface-raised text-fg-muted">
                    <Lock aria-hidden />
                    Pro
                </span>
            </div>
            <p className="mb-2 text-fg-muted">{description}</p>
            <Link
                to="/subscription-plans"
                className="app-quiet inline-flex min-h-8 items-center px-3 font-medium"
            >
                {ctaLabel}
            </Link>
        </div>
    );
}
