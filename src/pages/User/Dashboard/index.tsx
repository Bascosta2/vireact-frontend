import { useCallback, useEffect, useId, useState } from 'react';
import { useUser } from '@/redux/hooks/use-user';
import UserPage from '@/components/Layout/UserPage';
import { Button } from '@/components/app/Button';
import { Skeleton } from '@/components/app/Skeleton';
import { TrialBanner } from '@/components/app/TrialBanner';
import { getUserVideos, type Video } from '@/api/video';
import { getEditorUsage, type EditorUsage } from '@/api/editor';
import { getAnalyticsOverview, type AnalyticsOverview, type AnalyticsRange } from '@/api/analytics';
import { ANALYSIS_STATUS, UPLOAD_STATUS } from '@/constants';
import { isInProgress, statusKind } from '@/lib/video-status';
import { useActiveAnalyses } from '@/contexts/ActiveAnalysesContext';
import { primeVideoSummaries } from '@/lib/video-summaries';
import { HomeUpload } from './HomeUpload';
import { HomeSections } from './HomeSections';
import { MetricsWidget } from './HomeStats';
import { NextStepCard, PlanWidget, RecentWidget } from './HomeWidgets';
import { WorkflowMap } from './WorkflowMap';
import { nextWorkflowStep } from './workflow-steps';

/** Editor allowance for the workflow; null when it can't load (Home never blocks on it). */
function useEditorUsage() {
  const [usage, setUsage] = useState<EditorUsage | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    getEditorUsage()
      .then((u) => !cancelled && setUsage(u))
      .catch(() => !cancelled && setUsage(null));
    return () => {
      cancelled = true;
    };
  }, []);
  return usage;
}

export default function Dashboard() {
  const { name } = useUser();
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const list = await getUserVideos({ summary: true });
      primeVideoSummaries(list);
      setVideos(list.filter((v) => v.uploadStatus !== UPLOAD_STATUS.FAILED));
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = (name || '').trim().split(/\s+/)[0];
  return (
    <UserPage>
      <HomeUpload firstName={firstName} returning={Boolean(videos?.length)} />
      <div className="mx-auto w-full max-w-[var(--app-width)] px-4 pt-3 pb-8 md:px-6">
        {loadError ? (
          <div role="alert" className="app-panel flex flex-wrap items-center justify-between gap-3 p-3">
            <p>We couldn’t load your videos.</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>Try again</Button>
          </div>
        ) : videos === null ? (
          <div role="status" className="app-panel mt-4 divide-y divide-line">
            <span className="sr-only">Loading your videos…</span>
            {[0, 1, 2].map((id) => (
              <div key={id} className="flex items-center gap-3 px-3 py-2">
                <Skeleton className="size-[30px]" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="ml-auto h-3 w-16" />
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <NewUserHome />
        ) : (
          <>
            <ReturningHome videos={videos} />
            <TrialBanner className="mt-5 [&_span[aria-hidden]]:hidden [&_a]:border-control [&_a]:bg-surface [&_a]:text-fg [&_a:hover]:bg-surface-raised" />
          </>
        )}
      </div>
    </UserPage>
  );
}

function NewUserHome() {
  const headingId = useId();
  const editor = useEditorUsage();
  return (
    <div className="mt-3">
      <WorkflowMap headingId={headingId} data={{ analyzed: 0, latestId: null, editor }} />
    </div>
  );
}

function ReturningHome({ videos }: { videos: Video[] }) {
  const { job } = useActiveAnalyses();
  const workflowHeading = useId();
  const editor = useEditorUsage();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [overview, setOverview] = useState<AnalyticsOverview | null | undefined>(undefined);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getAnalyticsOverview(range)
      .then((data) => !cancelled && setOverview(data))
      .catch(() => !cancelled && setOverview(null));
    return () => {
      cancelled = true;
    };
  }, [range, retry]);

  const sorted = [...videos].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const inProgress = sorted.filter((v) => v._id !== job?.videoId && isInProgress(statusKind(v.analysisStatus, v.uploadStatus)));
  const analyzed = sorted.filter((v) => v.analysisStatus === ANALYSIS_STATUS.COMPLETED);
  const workflowData = { analyzed: analyzed.length, latestId: analyzed[0]?._id ?? null, editor, overview };
  const hasFollowUp = nextWorkflowStep(workflowData) !== 'analyze';
  const running = Boolean(job && job.stage !== 'ready' && job.stage !== 'failed');

  return (
    <HomeSections
      sections={{
        next: inProgress.length > 0 || hasFollowUp ? <NextStepCard data={workflowData} inProgress={inProgress} /> : null,
        metrics: analyzed.length > 0 ? (
          <MetricsWidget
            overview={overview && overview.range !== range ? undefined : overview}
            range={range}
            onRange={setRange}
            onRetry={() => {
              setOverview(undefined);
              setRetry((n) => n + 1);
            }}
          />
        ) : null,
        recent: <RecentWidget analyzed={analyzed} hasInProgress={inProgress.length > 0 || running} />,
        plan: analyzed.length > 0 ? <PlanWidget /> : null,
        guide: !analyzed.length || hasFollowUp ? <WorkflowMap headingId={workflowHeading} data={workflowData} showSpotlight={false} /> : null,
      }}
    />
  );
}
