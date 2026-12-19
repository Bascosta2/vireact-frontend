import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import UserPage from '@/components/Layout/UserPage';
import { PageHeader } from '@/components/app/PageHeader';
import { Button } from '@/components/app/Button';
import { Dropzone, type DropzoneHandle } from '@/components/app/Dropzone';
import { PresetPicker } from '@/components/app/PresetPicker';
import { FeatureChecklist } from '@/components/app/FeatureChecklist';
import { AdvancedAnalyticsCallout } from '@/components/app/AdvancedAnalyticsCallout';
import { ProgressPanel } from '@/components/app/ProgressPanel';
import { useQuota } from '@/hooks/useQuota';
import { limitPath } from '@/lib/plan-limits';
import { presetFeatureIds, type PresetId } from '@/lib/analysis-presets';
import { usePendingUpload, type PendingUploadState } from '@/contexts/PendingUploadContext';
import { useActiveAnalyses } from '@/contexts/ActiveAnalysesContext';
import { useSubscription } from '@/redux/hooks/use-subscription';
import { findFeature } from '@/data/analysis-features';
import { inspectVideoFile } from '@/lib/video-metadata';
import { cleanVideoTitle, fileExtension, formatDuration, formatFileSize, VIDEO_ERRORS } from '@/lib/video-file';
import { FileRow } from './FileRow';
import { Select, type SelectOption } from '@/components/app/Select';

const STORAGE_SELECTED = 'vireact-selected-feature-ids';
const STORAGE_PRESET = 'vireact-analysis-preset';
const STORAGE_PLATFORM = 'vireact-creator-platform';
const STORAGE_FOLLOWERS = 'vireact-creator-followers';
const STORAGE_USUAL_VIEWS = 'vireact-creator-usual-views';

const PLATFORM_OPTIONS: SelectOption[] = [
  { value: '', label: 'Choose a platform' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'instagram', label: 'Instagram Reels' },
  { value: 'youtube', label: 'YouTube Shorts' },
  { value: 'facebook', label: 'Facebook Reels' },
  { value: 'other', label: 'Other' },
];

const readStored = (key: string): string => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

const writeStored = (key: string, value: string) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* private mode: just not remembered */
  }
};

const loadStoredFeatures = (): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_SELECTED) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

const loadStoredPreset = (): PresetId => {
  const v = localStorage.getItem(STORAGE_PRESET);
  if (v === 'custom') return loadStoredFeatures().length > 0 ? 'custom' : 'full';
  return v === 'hook' ? 'hook' : 'full';
};

/** Rename by wrapping the same bytes in a new File; the server stores the uploaded file name. */
const withName = (file: File, title: string): File => {
  const ext = fileExtension(file.name);
  const safe = title.trim().replace(/[\\/:*?"<>|]+/g, ' ').trim();
  if (!safe || safe === cleanVideoTitle(file.name)) return file;
  return new File([file], `${safe}.${ext}`, { type: file.type, lastModified: file.lastModified });
};

function NewAnalysis() {
  const { pending, setPending, clearPending } = usePendingUpload();
  const { job, notifyState, start, retry, reset, enableNotifications } = useActiveAnalyses();
  const { plan } = useSubscription();
  const quota = useQuota();
  const goTo = useNavigate();
  const canUsePro = plan === 'pro' || plan === 'enterprise';

  const [fileError, setFileError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [title, setTitle] = useState(() => (pending?.file ? cleanVideoTitle(pending.file.name) : ''));
  const [preset, setPreset] = useState<PresetId>(() => pending?.preset ?? loadStoredPreset());
  const [customIds, setCustomIds] = useState<string[]>(() => {
    const saved = loadStoredFeatures();
    return pending?.preset === 'custom' && !saved.length ? presetFeatureIds('full', canUsePro) : saved;
  });
  const [featureError, setFeatureError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState(false);
  const dropzoneRef = useRef<DropzoneHandle>(null);
  const checksHeadingId = useId();
  const accountHeadingId = useId();
  const [platform, setPlatform] = useState(() => readStored(STORAGE_PLATFORM));
  const [followers, setFollowers] = useState(() => readStored(STORAGE_FOLLOWERS));
  const [usualViews, setUsualViews] = useState(() => readStored(STORAGE_USUAL_VIEWS));

  useEffect(() => writeStored(STORAGE_PLATFORM, platform), [platform]);
  useEffect(() => writeStored(STORAGE_FOLLOWERS, followers), [followers]);
  useEffect(() => writeStored(STORAGE_USUAL_VIEWS, usualViews), [usualViews]);

  const allowedCustom = customIds.filter((id) => findFeature(id) && (canUsePro || findFeature(id)?.tier !== 'pro'));
  const selectedIds = preset === 'custom' ? allowedCustom : presetFeatureIds(preset, canUsePro);

  useEffect(() => {
    localStorage.setItem(STORAGE_PRESET, preset);
  }, [preset]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SELECTED, JSON.stringify(selectedIds));
  }, [selectedIds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const acceptFile = useCallback(
    async (file: File) => {
      setChecking(true);
      setFileError(null);
      const result = await inspectVideoFile(file);
      setChecking(false);
      if (result.error) {
        setFileError(result.error);
        return;
      }
      if (pending?.videoMetadata?.previewUrl) URL.revokeObjectURL(pending.videoMetadata.previewUrl);
      const next: PendingUploadState = { file, displayName: file.name, videoMetadata: result.metadata };
      setPending(next);
      setTitle(cleanVideoTitle(file.name));
    },
    [pending, setPending]
  );

  const removeFile = () => {
    if (pending?.videoMetadata?.previewUrl) URL.revokeObjectURL(pending.videoMetadata.previewUrl);
    clearPending();
    setTitle('');
    setFileError(null);
    requestAnimationFrame(() => dropzoneRef.current?.focus());
  };

  const outOfQuota = quota.remaining === 0;

  const analyze = () => {
    if (!pending?.file) {
      setFileError(VIDEO_ERRORS.missing);
      dropzoneRef.current?.focus();
      return;
    }
    if (selectedIds.length === 0) {
      setFeatureError('Select at least one check');
      return;
    }
    if (outOfQuota) {
      // Out of analyses: straight to the free trial offer (it forwards to the plans page if the trial was used).
      setQuotaError(true);
      goTo(limitPath('videos'));
      return;
    }
    setFeatureError(null);
    const followerCount = followers ? Number(followers) : null;
    const usualCount = usualViews ? Number(usualViews) : null;
    void start(withName(pending.file, title), selectedIds, {
      platform: platform || null,
      followers: followerCount != null && Number.isFinite(followerCount) ? followerCount : null,
      usualViews: usualCount != null && Number.isFinite(usualCount) && usualCount > 0 ? usualCount : null,
    });
  };

  // The server can still refuse (another tab used the last analysis): same destination.
  const limitRefused = job?.stage === 'failed' && !job.videoId && /limit reached/i.test(job.errorMessage ?? '');
  useEffect(() => {
    if (!limitRefused) return;
    reset();
    goTo(limitPath('videos'));
  }, [limitRefused, reset, goTo]);

  const startOver = () => {
    if (pending?.videoMetadata?.previewUrl) URL.revokeObjectURL(pending.videoMetadata.previewUrl);
    clearPending();
    setTitle('');
    reset();
  };

  if (job) {
    return (
      <UserPage>
        <div className="mx-auto w-full max-w-[720px] px-4 py-8 md:px-8 md:py-10">
          <PageHeader title="New analysis" />
          <ProgressPanel
            stage={job.stage}
            uploadPercent={job.uploadPercent}
            startedAt={job.startedAt}
            fileName={cleanVideoTitle(job.fileName)}
            videoId={job.videoId}
            errorMessage={job.errorMessage}
            notifyState={notifyState}
            onNotify={enableNotifications}
            onRetry={job.stage === 'failed' && !job.videoId ? retry : undefined}
            onStartOver={startOver}
          />
        </div>
      </UserPage>
    );
  }

  const meta = pending?.videoMetadata ?? null;

  return (
    <UserPage>
      <div className="mx-auto w-full max-w-[720px] px-4 pt-8 md:px-8 md:pt-10">
        <PageHeader title="New analysis" subtitle="Add a short video. We'll score it and tell you what to fix." />

        <section aria-label="Video">
          {pending?.file && meta ? (
            <FileRow
              previewUrl={meta.previewUrl}
              title={title}
              onTitleChange={setTitle}
              details={[formatDuration(meta.duration), formatFileSize(meta.size)].filter(Boolean).join(' · ')}
              onReplace={() => dropzoneRef.current?.open()}
              onRemove={removeFile}
            />
          ) : null}
          <Dropzone
            ref={dropzoneRef}
            onFile={(f) => void acceptFile(f)}
            error={fileError}
            disabled={checking}
            label={checking ? 'Checking your video' : 'Drop a video here or choose a file'}
            className={pending?.file && meta ? 'hidden' : undefined}
          />
          {pending?.file && meta && fileError && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {fileError}
            </p>
          )}
        </section>

        <section className="mt-10" aria-labelledby={checksHeadingId}>
          <h2 id={checksHeadingId} className="mb-3 text-lg font-semibold text-fg">
            What should we analyze?
          </h2>
          <PresetPicker
            value={preset}
            onChange={(p) => {
              if (p === 'custom' && allowedCustom.length === 0) setCustomIds(selectedIds);
              if (pending?.preset) setPending({ ...pending, preset: p });
              setPreset(p);
              setFeatureError(null);
            }}
            canUsePro={canUsePro}
            labelledBy={checksHeadingId}
          />
          {preset === 'custom' && (
            <div className="mt-4">
              <FeatureChecklist
                selected={allowedCustom}
                onChange={(ids) => {
                  setCustomIds(ids);
                  setFeatureError(null);
                }}
                canUsePro={canUsePro}
                error={featureError}
              />
            </div>
          )}
          {preset !== 'custom' && <AdvancedAnalyticsCallout unlocked={canUsePro} />}
          {preset !== 'custom' && featureError && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">{featureError}</p>
          )}
        </section>

        <section className="mt-10" aria-labelledby={accountHeadingId}>
          <h2 id={accountHeadingId} className="text-lg font-semibold text-fg">
            Your account <span className="text-sm font-normal text-fg-muted">(optional)</span>
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            Predicted views fit your account best when we know how many views your recent videos usually get.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-sm font-medium text-fg" aria-hidden="true">Platform</span>
              <Select id="creator-platform" label="Platform" value={platform} options={PLATFORM_OPTIONS} onChange={setPlatform} className="sm:flex-1" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="creator-followers" className="text-sm font-medium text-fg">Followers</label>
              <input
                id="creator-followers"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 2500"
                value={followers}
                onChange={(e) => setFollowers(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                className="app-focus h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-fg placeholder:text-fg-subtle md:text-sm"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="creator-usual-views" className="text-sm font-medium text-fg">Usual views per video</label>
              <input
                id="creator-usual-views"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 1200"
                aria-describedby="creator-usual-views-hint"
                value={usualViews}
                onChange={(e) => setUsualViews(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                className="app-focus h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-fg placeholder:text-fg-subtle md:text-sm"
              />
              <span id="creator-usual-views-hint" className="text-xs text-fg-subtle">Roughly, across your last few posts.</span>
            </div>
          </div>
        </section>

        {/*
          Mobile: docked to the viewport right on top of the 64 px tab bar. Both are position:fixed against the
          same box, so scroll bounce and browser toolbar resizes can no longer open a gap between them (the old
          sticky bar lived inside the scrolling <main> and drifted away from the fixed tab bar).
          Desktop: an ordinary block at the end of the form.
        */}
        <div className="app-chrome app-edge-top md:before:hidden fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[190] px-4 pb-3 pt-3 md:static md:z-auto md:mt-10 md:bg-transparent md:px-0 md:pb-12 md:pt-0 md:backdrop-blur-none">
          <div className="mx-auto w-full max-w-[720px] md:max-w-none">
            <Button fullWidth onClick={analyze} className="md:w-auto md:min-w-[200px]">
              Analyze video
            </Button>
            <QuotaLine remaining={quota.remaining} total={quota.limit} lifetime={quota.lifetime} showError={quotaError} />
          </div>
        </div>
        {/* Room for the docked bar so the last section can scroll fully into view on mobile. */}
        <div aria-hidden="true" className="h-32 md:hidden" />
      </div>
    </UserPage>
  );
}

function QuotaLine({ remaining, total, lifetime, showError }: { remaining: number | null; total: number | null; lifetime: boolean; showError: boolean }) {
  if (remaining == null || total == null) return null;
  if (remaining === 0) {
    return (
      <p role={showError ? 'alert' : undefined} className="mt-2 text-sm text-fg-muted">
        <span className={showError ? 'font-medium text-danger' : undefined}>
          {lifetime ? `You've used both free analyses on the Free plan.` : `You've used all ${total} analyses this month.`}
        </span>{' '}
        <Link to={limitPath('videos')} className="app-focus rounded font-medium text-accent hover:underline">
          {lifetime ? 'Keep going' : 'Upgrade'}
        </Link>
      </p>
    );
  }
  if (lifetime) {
    return (
      <p className="tabular mt-2 text-sm text-fg-muted">
        Uses 1 of your {remaining} remaining free {remaining === 1 ? 'analysis' : 'analyses'}. The Free plan includes {total} in total.
      </p>
    );
  }
  return <p className="tabular mt-2 text-sm text-fg-muted">Uses 1 of your {remaining} analyses this month.</p>;
}

export default NewAnalysis;
