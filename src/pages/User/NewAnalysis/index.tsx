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

  const meta = pending?.videoMetadata ?? null;
  const preview = (
    <section aria-label="Video preview" className="app-panel flex min-w-0 flex-col gap-4 p-4">
      <h2>Preview</h2>
      {meta?.previewUrl ? (
        <video
          aria-label={title || 'Selected video'}
          src={meta.previewUrl}
          className="max-h-[58dvh] w-full rounded bg-canvas object-contain"
          controls
          playsInline
          preload="metadata"
        />
      ) : (
        <div className="grid min-h-60 flex-1 place-items-center rounded bg-canvas p-4 text-center text-sm text-fg-muted">
          {job ? 'No local preview available.' : 'Choose a video on this page to preview it before analysis.'}
        </div>
      )}
    </section>
  );

  return (
    <UserPage>
      <div className="mx-auto w-full max-w-[var(--app-width)] px-4 py-6">
        <PageHeader title="New analysis" subtitle="Add a short video. We'll score it and tell you what to fix." />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {job ? (
            <>
              <div className="min-w-0 max-lg:order-last">{preview}</div>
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
            </>
          ) : (
            <>
              <div className="app-panel min-w-0 p-4">
                <section aria-label="Video">
                  <h2 className="mb-3">Video</h2>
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

                <section className="mt-4 border-t border-line pt-4" aria-labelledby={checksHeadingId}>
                  <h2 id={checksHeadingId} className="mb-3 app-section-title">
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

                <section className="mt-4 border-t border-line pt-4" aria-labelledby={accountHeadingId}>
                  <h2 id={accountHeadingId} className="app-section-title">
                    Your account <span className="text-sm font-normal text-fg-muted">(optional)</span>
                  </h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Predicted views fit your account best when we know how many views your recent videos usually get.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-[1.1fr_1fr_1fr]">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <span className="app-label" aria-hidden="true">Platform</span>
                      <Select id="creator-platform" label="Platform" value={platform} options={PLATFORM_OPTIONS} onChange={setPlatform} className="[&>button]:min-w-0" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <label htmlFor="creator-followers" className="app-label">Followers</label>
                      <input
                        id="creator-followers"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="e.g. 2500"
                        value={followers}
                        onChange={(e) => setFollowers(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                        className="app-focus app-input w-full"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <label htmlFor="creator-usual-views" className="app-label">Usual views per video</label>
                      <input
                        id="creator-usual-views"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="e.g. 1200"
                        aria-describedby="creator-usual-views-hint"
                        value={usualViews}
                        onChange={(e) => setUsualViews(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                        className="app-focus app-input w-full"
                      />
                      <span id="creator-usual-views-hint" className="text-xs text-fg-subtle">Roughly, across your last few posts.</span>
                    </div>
                  </div>
                </section>
                <footer className="app-chrome fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[190] flex flex-wrap items-center justify-between gap-3 border-t border-line p-4 md:sticky md:bottom-0 md:z-20 md:-mx-4 md:-mb-4 md:mt-4 md:bg-surface">
                  <QuotaLine remaining={quota.remaining} total={quota.limit} lifetime={quota.lifetime} showError={quotaError} />
                  <Button onClick={analyze} className="max-md:w-full">Analyze video</Button>
                </footer>
              </div>
              <div className="min-w-0 max-md:mb-40 lg:sticky lg:top-4">{preview}</div>
            </>
          )}
        </div>
      </div>
    </UserPage>
  );
}

function QuotaLine({ remaining, total, lifetime, showError }: { remaining: number | null; total: number | null; lifetime: boolean; showError: boolean }) {
  if (remaining == null || total == null) return null;
  if (remaining === 0) {
    return (
      <p role={showError ? 'alert' : undefined} className="text-xs text-fg-muted">
        <span className={showError ? 'font-medium text-danger' : undefined}>
          {lifetime ? `You've used both free analyses on the Free plan.` : `You've used all ${total} analyses this month.`}
        </span>{' '}
        <Link to={limitPath('videos')} className="app-focus rounded font-medium text-fg hover:underline">
          {lifetime ? 'Keep going' : 'Upgrade'}
        </Link>
      </p>
    );
  }
  if (lifetime) {
    return (
      <p className="tabular text-xs text-fg-muted">
        Uses 1 of your {remaining} remaining free {remaining === 1 ? 'analysis' : 'analyses'}. The Free plan includes {total} in total.
      </p>
    );
  }
  return <p className="tabular text-xs text-fg-muted">Uses 1 of your {remaining} analyses this month.</p>;
}

export default NewAnalysis;
