import { useId } from 'react';
import { Button } from '@/components/app/Button';

type FileRowProps = {
  previewUrl: string;
  title: string;
  onTitleChange: (value: string) => void;
  details: string;
  onReplace: () => void;
  onRemove: () => void;
};

export function FileRow({ previewUrl, title, onTitleChange, details, onReplace, onRemove }: FileRowProps) {
  const inputId = useId();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <video
        src={`${previewUrl}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="h-16 w-9 shrink-0 rounded-sm bg-canvas object-cover"
      />
      <div className="min-w-36 flex-1">
        <label htmlFor={inputId} className="text-sm font-medium text-fg-muted">
          Video name
        </label>
        <input
          id={inputId}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          maxLength={120}
          className="app-focus app-input mt-1 w-full"
        />
        {details && <p className="tabular mt-2 text-sm text-fg-muted">{details}</p>}
      </div>
      <div className="flex gap-2 sm:flex-col">
        <Button variant="secondary" size="sm" onClick={onReplace}>
          Replace
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove}>
          Remove
        </Button>
      </div>
    </div>
  );
}
