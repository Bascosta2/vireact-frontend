import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { NeedsResultsItem } from '@/api/analytics';
import { formatChartDate } from '@/components/charts/chart-theme';
import { AverageScore, OverviewSummary, ResultsNotice } from './OverviewSummary';

describe('Analytics overview', () => {
  it('keeps day-only chart dates on the same calendar day', () => {
    expect(formatChartDate('2026-12-19')).toBe('Dec 19, 2026');
  });

  it('keeps all five metrics and their context in one responsive strip', () => {
    const html = renderToStaticMarkup(
      <OverviewSummary
        kpis={{
          avgScore: 42.7, prevAvgScore: 42.7, scoreDelta: 0, bestScore: 78,
          videosAnalyzed: 15, viewsLogged: 12400, resultsLogged: 4, postsPerWeek: 1.5, weeklyStreak: 3,
        }}
        accuracy={{ total: 4, beat: 1, within: 2, under: 1, withinRate: 0.5, medianRatio: null }}
      />
    );
    expect(html.match(/app-panel/g)).toHaveLength(1);
    expect(html).toContain('grid-cols-2');
    expect(html.match(/app-number/g)).toHaveLength(5);
    for (const value of ['42.7', 'Fair', 'No change', 'vs 42.7', 'Best score: 78', '12.4K', 'From 4 posts', '50%', '2 of 4 in range', '1.5', '3-week analysis streak']) {
      expect(html).toContain(value);
    }
  });

  it.each([[39, 'Needs work'], [40, 'Fair'], [69, 'Fair'], [70, 'Strong'], [null, '–']] as const)(
    'labels an average of %s as %s',
    (score, word) => expect(renderToStaticMarkup(<AverageScore score={score} />)).toContain(word)
  );

  it('offers one direct action or a video chooser only when results are pending', () => {
    const video: NeedsResultsItem = {
      videoId: 'one', title: 'Example.mp4', thumbnailUrl: null, createdAt: '2026-12-19', postedAt: null, score: 70,
    };
    const notice = (videos: NeedsResultsItem[]) => renderToStaticMarkup(
      <ResultsNotice videos={videos} onLog={vi.fn()} onShowVideos={vi.fn()} />
    );
    expect(notice([])).toBe('');
    expect(notice([video])).toContain('Log views');
    const multiple = notice([video, { ...video, videoId: 'two' }]);
    expect(multiple).toContain('Choose video');
    expect(multiple.match(/<button/g)).toHaveLength(1);
  });
});
