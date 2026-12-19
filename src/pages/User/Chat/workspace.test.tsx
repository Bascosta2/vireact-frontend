import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Video } from '@/api/video';
import type { FrameFeedback } from '@/types/video-feedback';
import { ScriptTable } from '@/components/domain/ScriptSuggestions/ScriptTable';
import FeedbackFixCard from '@/components/domain/FeedbackFixCard';
import { CoachMessage } from './CoachMessage';
import { ReportDetails } from './ReportDetails';
import { WorkspaceHeader } from './WorkspaceHeader';
import { byImpact } from './report-format';

const subscription = vi.hoisted(() => ({ plan: 'free', status: 'succeeded' }));
vi.mock('@/redux/hooks/use-subscription', () => ({ useSubscription: () => subscription }));

describe('video workspace', () => {
    it('keeps all eight report destinations available without requiring analysis fields', () => {
        const video = { _id: 'example', filename: 'Example.mp4', viralityScore: 40 } as Video;
        const html = renderToStaticMarkup(
            <MemoryRouter><WorkspaceHeader video={video} videos={[]} view="report" /></MemoryRouter>
        );
        for (const id of ['overview', 'scores', 'predictions', 'video', 'moments', 'rewrites', 'details', 'history']) {
            expect(html).toContain(`value="report-${id}"`);
        }
        expect(html).toContain('Fair');
        expect(html).toContain('href="/videos/example/coach"');
        expect(html).toContain('href="/videos/example/scripts"');
    });

    it('shows highest impact first, then earliest timestamp, without reordering the response', () => {
        const items = [{ severity: 2, tStart: 1 }, { severity: 5, tStart: 12 }, { severity: 5, tStart: 7 }] as FrameFeedback[];
        expect(byImpact(items).map(i => i.tStart)).toEqual([7, 12, 1]);
        expect(items.map(i => i.tStart)).toEqual([1, 12, 7]);
    });

    it('keeps advanced details gated and presents unlocked triggers and drivers as lists', () => {
        const analysis = {
            features: { advanced: { emotionalTriggers: ['Surprise'], retentionDrivers: ['Payoff'] } },
        } as Video['analysis'];
        const render = () => renderToStaticMarkup(<MemoryRouter><ReportDetails analysis={analysis} /></MemoryRouter>);
        for (const plan of ['free', 'premium']) {
            subscription.plan = plan;
            const html = render();
            expect(html).toContain('advanced-analytics-locked');
            expect(html).not.toContain('Surprise');
            expect(html).not.toContain('Payoff');
        }
        for (const plan of ['pro', 'enterprise']) {
            subscription.plan = plan;
            const html = render();
            expect(html).toContain('<li>Surprise</li>');
            expect(html).toContain('<li>Payoff</li>');
        }
    });

    it('keeps the before/after and distinguishes seekable timestamps from plain time labels', () => {
        const item = { id: 'one', tStart: 1, tEnd: 4, category: 'hook', severityLabel: 'important',
            fix: { type: 'replace_line', before: 'Before', after: 'After' } } as FrameFeedback;
        const html = renderToStaticMarkup(<FeedbackFixCard item={item} onSeek={() => {}} />);
        expect(html).toContain('00:01 – 00:04</button>');
        expect(html).toContain('<del>Before</del>');
        expect(html).toContain('After');
        expect(renderToStaticMarkup(<FeedbackFixCard item={item} />)).not.toContain('<button');
    });

    it('renders numbered coaching advice as a list while preserving prose and decimal times', () => {
        for (const text of ['Steps: 1. Cut 0.5s. 2. Hold.', 'Steps:\n1) Cut 0.5s.\n2) Hold.']) {
            const html = renderToStaticMarkup(<CoachMessage text={text} />);
            expect(html).toContain('<p>Steps:</p>');
            expect(html).toContain('<ol ');
            expect(html).toContain('<li>Cut 0.5s.</li><li>Hold.</li>');
        }
        const legacy = renderToStaticMarkup(<CoachMessage text="Hook — What's wrong: Slow. Suggestions to improve: - Cut - Move" />);
        expect(legacy).toContain('<h3>Hook</h3>');
        expect(legacy).toContain('<li>Cut</li><li>Move</li>');
    });

    it('shows all four script columns and the original timed beat', () => {
        const html = renderToStaticMarkup(<ScriptTable beats={[{ tStart: 2, tEnd: 7, say: 'Line', onScreenText: 'Caption', visual: 'Close-up' }]} />);
        for (const label of ['Time', 'Say', 'On-screen text', 'Shot']) expect(html).toContain(`${label}</th>`);
        for (const value of ['0:02–0:07', 'Line', 'Caption', 'Close-up']) expect(html).toContain(value);
    });
});
