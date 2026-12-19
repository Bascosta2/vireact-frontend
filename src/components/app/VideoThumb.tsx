import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { freshThumbnail } from '@/lib/thumbnail-refresh';
import { patchVideoSummary } from '@/lib/video-summaries';
import { cn } from '@/lib/utils';

export function VideoThumb({
  video,
  className,
  iconClassName = 'h-6 w-6',
}: {
  video: { _id: string; thumbnailUrl?: string | null };
  className?: string;
  iconClassName?: string;
}) {
  const [src, setSrc] = useState<string | null>(video.thumbnailUrl ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(video.thumbnailUrl ?? null);
    setFailed(false);
  }, [video.thumbnailUrl]);

  const onError = () => {
    const broken = src;
    setFailed(true);
    void freshThumbnail(video._id).then((url) => {
      if (url && url !== broken) {
        setSrc(url);
        setFailed(false);
        patchVideoSummary(video._id, { thumbnailUrl: url });
      }
    });
  };

  return (
    <div className={cn('relative overflow-hidden bg-canvas', className)}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={onError} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-surface-raised text-fg-muted" aria-hidden="true">
          <Film className={iconClassName} />
        </div>
      )}
    </div>
  );
}
