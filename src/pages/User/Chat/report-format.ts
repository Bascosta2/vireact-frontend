import type { FrameFeedback } from '@/types/video-feedback';

export const REPORT_SECTIONS = [
    ['report-overview', 'Overview'],
    ['report-video', 'Video'],
    ['report-scores', 'Scores'],
    ['report-moments', 'Moments'],
    ['report-predictions', 'Predictions'],
    ['report-rewrites', 'Rewrites'],
    ['report-details', 'Details'],
    ['report-history', 'History'],
] as const;

export function byImpact(items: readonly FrameFeedback[]) {
    return [...items].sort((a, b) => b.severity - a.severity || a.tStart - b.tStart);
}

export function formatViews(n: number | null | undefined): string {
    if (n === null || n === undefined) return '—';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
    return String(n);
}
