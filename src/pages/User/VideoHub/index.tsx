import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Lock, Plus } from 'lucide-react';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { ScriptTable } from '@/components/domain/ScriptSuggestions/ScriptTable';
import UserPage from '@/components/Layout/UserPage';
import { PageHeader } from '@/components/app/PageHeader';
import { Button, ButtonLink } from '@/components/app/Button';
import Fallback from '@/components/Fallback';
import { getUserVideos, type Video } from '@/api/video';
import { useSubscription } from '@/redux/hooks/use-subscription';
import { VIDEO_VIEW_SUFFIX, type VideoViewId } from '@/lib/app-nav';
import { SCRIPT_IDEAS_PER_VIDEO, scriptAccessForPlan } from '@/lib/plan-limits';
import { pickHubVideo, readLastVideo } from '@/lib/video-hub';
import { cleanVideoTitle } from '@/lib/video-file';

const COPY: Record<VideoViewId, { title: string; subtitle: string; pitch: string }> = {
  report: {
    title: 'Reports',
    subtitle: 'A score, predicted views and timestamped fixes for every video you analyze.',
    pitch: 'Analyze a video to get your first report.',
  },
  coach: {
    title: 'Coach',
    subtitle: 'A coach that has watched your video and answers questions about it.',
    pitch: 'Analyze a video and the coach is ready to talk it through with you.',
  },
  scripts: {
    title: 'Scripts',
    subtitle: `${SCRIPT_IDEAS_PER_VIDEO} script ideas written for each video, ready to film.`,
    pitch: `Analyze a video to get ${SCRIPT_IDEAS_PER_VIDEO} script ideas fitted to it.`,
  },
};

// Illustrative examples for the empty workspace, never shown as a creator's results.
const SAMPLE_IDEAS = ['Score first', 'Bold claim', 'Big question', 'Common mistake', 'Three steps', 'Mid story', 'Myth buster', 'Before after', 'Your turn', 'Held back'];

function ReportSample() {
  const fixes = [
    ['0:00', 'Hook', 'Open on the result, not the setup. You lose a third of viewers in the first two seconds.'],
    ['0:07', 'Pacing', 'Cut the pause after "so basically". Nothing new happens for 1.8 seconds.'],
    ['0:15', 'Caption', 'Your caption covers the product. Move it to the top third.'],
  ];
  return (
    <div>
      <div className="app-panel flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <div><p className="app-label">Virality score</p><ScoreLabel score={78} className="app-number" /></div>
        <div><p className="app-label">Estimated range</p><p className="tabular">12K to 30K views</p></div>
      </div>
      <ul className="mt-3">
        {fixes.map(([time, area, text]) => (
          <li key={time} className="app-row flex gap-3 py-3">
            <span className="tabular text-fg-muted">{time}</span>
            <span className="min-w-0">
              <span className="font-medium text-fg">{area}: </span>
              <span className="text-fg-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CoachSample() {
  return (
    <div className="app-reading divide-y divide-line">
      <div className="py-3">
        <p className="app-label">You</p>
        Why did people drop off at 0:07?
      </div>
      <div className="py-3">
        <p className="app-label">Coach</p>
        At 0:07 you pause for almost two seconds and repeat the setup. Cut from "so basically" straight to the reveal, and keep
        the on-screen text up while you do it.
      </div>
      <div className="py-3">
        <p className="app-label">You</p>
        Give me a stronger first line.
      </div>
    </div>
  );
}

function ScriptsSample({ open }: { open: number }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <ul className="grid grid-cols-2 lg:grid-cols-1">
        {SAMPLE_IDEAS.map((idea, i) => (
          <li
            key={idea}
            className={`app-row flex items-center gap-2 px-2 ${i === 0 ? 'bg-surface-raised' : 'text-fg-muted'}`}
          >
            {i >= open && <Lock className="h-3 w-3" aria-label="Locked" />}
            {idea}
          </li>
        ))}
      </ul>
      <div className="min-w-0">
        <h2 className="mb-3">{SAMPLE_IDEAS[0]}</h2>
        <ScriptTable beats={[{ tStart: 0, tEnd: 3, say: 'I scored my own video 41 out of 100. Here is what fixed it.', onScreenText: '41/100', visual: 'Show the score on screen, then cut to you.' }]} />
      </div>
      <p className="app-label lg:col-span-2">
        {open >= SCRIPT_IDEAS_PER_VIDEO
          ? `All ${SCRIPT_IDEAS_PER_VIDEO} full scripts open on your plan.`
          : `${open} of ${SCRIPT_IDEAS_PER_VIDEO} full scripts open on your plan. Every idea name is shown.`}
      </p>
    </div>
  );
}

/**
 * Sidebar entry for one view of an analysed video. It opens that view on the video the person last
 * opened, or on their newest analysed video. With nothing analysed yet it shows a sample of the view.
 */
export default function VideoHub({ view }: { view: VideoViewId }) {
  const { plan } = useSubscription();
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setVideos(null);
    getUserVideos({ summary: true })
      .then(setVideos)
      .catch(() => setError(true));
  }, []);

  useEffect(load, [load]);

  if (!videos && !error) return <Fallback />;

  const { open, running } = pickHubVideo(videos ?? [], readLastVideo());
  if (open) return <Navigate to={`/videos/${open._id}${VIDEO_VIEW_SUFFIX[view]}`} replace />;

  const copy = COPY[view];
  return (
    <UserPage>
      <div className="min-w-0 w-full px-3 py-5 md:px-6 [overflow-wrap:anywhere]">
        <PageHeader title={copy.title} subtitle={copy.subtitle} />

        {error ? (
          <div role="alert" className="mb-6 border-b border-line pb-4">
            <p className="text-sm font-medium text-fg">We couldn't load your videos.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={load}>
              Try again
            </Button>
          </div>
        ) : running ? (
          <div className="mb-6 flex items-center gap-3 border-b border-line pb-4" role="status">
            <Loader2 className="text-fg-muted motion-safe:animate-spin" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm text-fg">
              <span className="font-medium">{cleanVideoTitle(running.filename ?? "Your video")}</span> is being analyzed. It opens here when it's ready.
            </p>
            <ButtonLink to={`/videos/${running._id}`} variant="secondary" size="sm">
              View
            </ButtonLink>
          </div>
        ) : (
          <div className="mb-6 flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-fg">{copy.pitch}</p>
            <ButtonLink to="/new" size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Analyze your first video
            </ButtonLink>
          </div>
        )}

        <p className="app-badge mb-3 bg-surface-raised">Sample</p>
        {view === 'report' && <ReportSample />}
        {view === 'coach' && <CoachSample />}
        {view === 'scripts' && <ScriptsSample open={scriptAccessForPlan(plan)} />}
      </div>
    </UserPage>
  );
}
