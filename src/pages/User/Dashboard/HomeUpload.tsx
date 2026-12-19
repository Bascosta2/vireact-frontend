import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useActiveAnalyses } from '@/contexts/ActiveAnalysesContext';
import { usePendingUpload } from '@/contexts/PendingUploadContext';
import type { PresetId } from '@/lib/analysis-presets';
import { cn } from '@/lib/utils';
import { cleanVideoTitle, VIDEO_ACCEPT, VIDEO_ERRORS, VIDEO_RULES_HINT } from '@/lib/video-file';
import { inspectVideoFile } from '@/lib/video-metadata';
import './home-upload.css';

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'full', label: 'Full analysis' },
  { id: 'hook', label: 'Hook check' },
  { id: 'custom', label: 'Custom' },
];

export function HomeUpload({ firstName, returning }: { firstName: string; returning: boolean }) {
  const navigate = useNavigate();
  const { pending, setPending } = usePendingUpload();
  const { job, reset } = useActiveAnalyses();
  const running = job && job.stage !== 'ready' && job.stage !== 'failed';
  const [preset, setPreset] = useState<PresetId>('full');
  const [checking, setChecking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const errorId = useId();
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file || checking || running) return;
    setChecking(true);
    setError(null);
    try {
      const result = await inspectVideoFile(file);
      if (!mounted.current) {
        if (result.metadata) URL.revokeObjectURL(result.metadata.previewUrl);
        return;
      }
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      // /new shows the previous job until it is reset. Never replace a running job.
      if (job) reset();
      if (pending?.videoMetadata?.previewUrl) URL.revokeObjectURL(pending.videoMetadata.previewUrl);
      setPending({ file, displayName: file.name, videoMetadata: result.metadata, preset });
      navigate('/new');
    } catch {
      setError(VIDEO_ERRORS.unreadable);
    } finally {
      setChecking(false);
    }
  };

  return (
    <header>
      <div className="home-clay flex min-h-[200px] items-center justify-center px-4 pt-6 pb-28 text-center">
        <h1 className="app-greeting min-w-0 [overflow-wrap:anywhere]">
          {returning ? 'Welcome back' : 'Welcome'}{firstName && `, ${firstName}`}
        </h1>
      </div>
      <div
        className={cn(
          'app-panel relative mx-auto -mt-[88px] w-[calc(100%-2rem)] max-w-[720px] p-4 sm:p-5',
          dragging && 'border-accent bg-surface-raised',
          error && 'border-danger'
        )}
        onDragOver={(e) => {
          e.preventDefault();
          if (!checking && !running) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void onFile(e.dataTransfer.files[0]);
        }}
      >
        {running ? (
          <Link to="/new" className="flex items-center justify-between gap-3 py-4">
            <span className="min-w-0">
              <span className="app-section-title block truncate">{cleanVideoTitle(job.fileName)}</span>
              <span className="app-label" role="status">
                {job.stage === 'uploading' ? `Uploading ${Math.round(job.uploadPercent)}%` : job.stage === 'preparing' ? 'Preparing your video' : 'Analyzing your video'}
              </span>
            </span>
            <span className="app-quiet shrink-0 px-3 py-2">View progress</span>
          </Link>
        ) : (
          <>
            <h2 className="app-section-title">{checking ? 'Checking your video…' : 'Drop a video to analyze'}</h2>
            <p id={hintId} className="mt-1 text-xs text-fg-muted">{VIDEO_RULES_HINT}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div role="group" aria-label="Analysis preset" className="grid grid-cols-[auto_auto_auto] rounded-md border border-control">
                {PRESETS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={checking}
                    aria-pressed={preset === id}
                    onClick={() => setPreset(id)}
                    className="min-h-8 px-2 text-xs font-medium text-fg-muted first:rounded-l-md last:rounded-r-md hover:text-fg aria-pressed:bg-surface-raised aria-pressed:text-fg sm:px-3 sm:text-sm"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                ref={input}
                type="file"
                hidden
                accept={VIDEO_ACCEPT}
                onChange={(e) => {
                  void onFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="app-primary min-h-9 rounded-md px-5 font-semibold disabled:opacity-60"
                aria-describedby={error ? `${errorId} ${hintId}` : hintId}
                onClick={() => input.current?.click()}
                disabled={checking}
              >
                Choose file
              </button>
            </div>
            {error && <p id={errorId} role="alert" className="mt-2 text-danger">{error}</p>}
            {job?.stage === 'ready' && job.videoId && (
              <p role="status" className="mt-3">
                Analysis ready. <Link className="underline underline-offset-2" to={`/videos/${job.videoId}`}>Open results</Link>
              </p>
            )}
            {job?.stage === 'failed' && (
              <p role="alert" className="mt-3">
                Analysis failed. <Link className="underline underline-offset-2" to="/new">Review and retry</Link>
              </p>
            )}
          </>
        )}
      </div>
    </header>
  );
}
