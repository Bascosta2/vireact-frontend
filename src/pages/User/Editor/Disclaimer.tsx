import { Info } from 'lucide-react';

/**
 * Shown on upload and on the review screen: the editor works from the creator's own footage. With AI
 * shots on (`withShots`), it can also add short generated shots, but only ones the creator approved.
 */
export function FootageDisclaimer({ compact = false, withShots = false }: { compact?: boolean; withShots?: boolean }) {
  if (withShots) {
    return (
      <p className={compact ? 'text-xs text-fg-subtle' : 'flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm text-fg-muted'}>
        {!compact && <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
        <span>
          Your footage is the base of the edit. Besides cutting, captions, graphics, music and sound, the editor adds AI-generated shots only where you approve them.
          They are labeled AI shots here; label the video as AI-generated content when you post it.
        </span>
      </p>
    );
  }
  return (
    <p className={compact ? 'text-xs text-fg-subtle' : 'flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm text-fg-muted'}>
      {!compact && <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
      <span>
        The editor works only with the footage you upload. It cuts, reorders, captions, zooms, and adds animated graphics, illustrations, music and sound effects,
        but it can&rsquo;t film or create new clips.
      </span>
    </p>
  );
}
