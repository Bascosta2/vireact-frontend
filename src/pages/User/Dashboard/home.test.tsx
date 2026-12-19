import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { AnalyticsOverview, AnalyticsRange } from '@/api/analytics';
import type { EditorUsage } from '@/api/editor';
import type { Video } from '@/api/video';
import { PendingUploadProvider } from '@/contexts/PendingUploadContext';
import { HomeUpload } from './HomeUpload';
import { MetricsWidget } from './HomeStats';
import { NextStepCard, RecentWidget } from './HomeWidgets';
import { DEFAULT_HOME_LAYOUT, moveWidget } from './home-layout';

vi.mock('@/contexts/ActiveAnalysesContext', () => ({ useActiveAnalyses: () => ({ job: null }) }));
vi.mock('@/lib/recent-items', () => ({
  useRecentItems: () => [{ href: '/videos/old', pinned: true }, { href: '/videos/new' }, { href: '/videos/deleted' }],
}));

const render = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

function stats(count: number, range: AnalyticsRange = '30d') {
  const overview = {
    range,
    kpis: {
      avgScore: 63, prevAvgScore: 58, scoreDelta: 5, bestScore: 85, videosAnalyzed: count,
      viewsLogged: 1500, resultsLogged: 1, postsPerWeek: 2, weeklyStreak: 1,
    },
    scoreSeries: Array.from({ length: count }, (_, i) => ({
      videoId: String(i), date: `2026-12-1${i}T12:00:00`, score: 40 + i, rollingAvg: null, title: '',
    })),
  } as AnalyticsOverview;
  return render(<MetricsWidget overview={overview} range={range} onRange={vi.fn()} onRetry={vi.fn()} />);
}

describe('Home', () => {
  it('offers the same file picker and presets to new and returning creators', () => {
    for (const returning of [false, true]) {
      const html = render(<PendingUploadProvider><HomeUpload firstName="there" returning={returning} /></PendingUploadProvider>);
      expect(html).toContain(returning ? 'Welcome back, there' : 'Welcome, there');
      expect(html).toContain('Drop a video to analyze');
      expect(html).toContain('Choose file');
      expect(html.match(/app-primary/g)).toHaveLength(1);
      expect(html).toMatch(/aria-pressed="true"[^>]*>Full analysis/);
      expect(html).toContain('Hook check');
      expect(html).toContain('Custom');
    }
  });

  it('shows only the four stats below three scores and no comparison for all time', () => {
    const two = stats(2);
    expect(two.match(/app-number/g)).toHaveLength(4);
    expect(two).toContain('+5');
    expect(two).not.toContain('Score over time');
    expect(two).not.toContain('Updated just now');
    const three = stats(3, 'all');
    expect(three).toContain('Score over time');
    expect(three).toContain('Posts per week');
    expect(three).toContain('Dec 12, 2026');
    expect(three).not.toContain('+5');
  });

  it('keeps the first real-views deep link available even with an unused edit', () => {
    const html = render(<NextStepCard inProgress={[]} data={{
      analyzed: 2, latestId: 'new',
      editor: { available: true, canStart: true, used: 0 } as EditorUsage,
      overview: { needsResults: [{ videoId: 'new' }, { videoId: 'old' }] } as AnalyticsOverview,
    }} />);
    expect(html).toContain('2 videos are waiting for real views.');
    expect(html).toContain('Log views');
    expect(html).toContain('href="/analytics?tab=videos&amp;log=new"');
  });

  it('merges opened reports with current results and uses shared score words', () => {
    const analyzed = ['new', 'second', 'third', 'old'].map((_id, i) => ({
      _id, title: _id, viralityScore: [70, 40, 39, 91][i], createdAt: '2026-12-19T12:00:00',
    })) as Video[];
    const html = render(<RecentWidget analyzed={analyzed} hasInProgress={false} />);
    expect(html.match(/href="\/videos\/new"/g)).toHaveLength(1);
    expect(html).toContain('href="/videos/old"');
    expect(html).not.toContain('/videos/deleted');
    for (const word of ['Strong', 'Fair', 'Needs work', 'Dec 19, 2026']) expect(html).toContain(word);
  });

  it('moves only between displayed sections when a section has no content', () => {
    const moved = moveWidget(DEFAULT_HOME_LAYOUT, 'recent', -1, ['next', 'recent', 'guide']);
    expect(moved.order).toEqual(['recent', 'metrics', 'next', 'plan', 'guide']);
    expect(moved.hidden).toEqual([]);
  });
});
