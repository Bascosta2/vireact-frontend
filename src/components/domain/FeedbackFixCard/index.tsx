import ScriptDiff from '@/components/domain/ScriptDiff';
import type { FrameFeedback, ScriptRewrite } from '@/types/video-feedback';

/**
 * One actionable feedback item: timestamp chip (click to seek the player), what was
 * observed, why it costs retention, and the literal fix as a diff.
 */

/** Label for the replacement side, matched to what the fix actually changes. */
const AFTER_LABELS: Record<string, string> = {
  replace_line: 'Say this instead',
  cut: 'Make this cut',
  trim: 'Trim to this',
  add_text_overlay: 'Add this overlay',
  add_sound: 'Add this sound',
  reshoot_note: 'Reshoot like this',
};

const toMmSs = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

function Timestamp({ start, end = start, onSeek }: { start: number; end?: number; onSeek?: (s: number) => void }) {
  const label = toMmSs(start) === toMmSs(end) ? toMmSs(start) : `${toMmSs(start)} – ${toMmSs(end)}`;
  return onSeek ? (
    <button type="button" onClick={() => onSeek(start)} title="Jump to this moment"
      className="app-quiet tabular min-h-7 px-2 text-xs">{label}</button>
  ) : <span className="tabular text-xs">{label}</span>;
}

const row = 'app-row scroll-mt-3 px-2 py-3 [overflow-wrap:anywhere]';

interface FeedbackFixCardProps {
  item: FrameFeedback;
  /** Seek the player to a time in seconds. Omitted when no stream is available. */
  onSeek?: (seconds: number) => void;
  /** Highlight state, used when a chat reply cites this item. */
  isHighlighted?: boolean;
}

export function FeedbackFixCard({ item, onSeek, isHighlighted = false }: FeedbackFixCardProps) {
  const afterLabel = AFTER_LABELS[item.fix?.type ?? ''] ?? 'Use this';

  return (
    <div
      id={`feedback-${item.id}`}
      className={`${row} ${isHighlighted ? 'bg-surface-raised' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Timestamp start={item.tStart} end={item.tEnd} onSeek={onSeek} />
        <span className="font-medium">{item.category}</span>
        <span className="app-badge bg-surface-raised text-fg-muted">{item.severityLabel}</span>
        {isHighlighted && <span className="app-label">Cited by Coach</span>}
        {item.isLegacy ? (
          <span
            className="app-label"
            title="Generated before frame-level fixes shipped. Re-analyze for a literal fix."
          >
            directional
          </span>
        ) : null}
      </div>

      {item.observed ? <p className="font-medium">{item.observed}</p> : null}
      {item.issue ? <p className="mt-1 text-fg-muted">{item.issue}</p> : null}

      <ScriptDiff before={item.fix?.before} after={item.fix?.after ?? ''} afterLabel={afterLabel} />

      {item.expectedImpact ? (
        <p className="mt-2 text-fg-muted">Expected: {item.expectedImpact}</p>
      ) : null}
    </div>
  );
}

interface ScriptRewriteCardProps {
  rewrite: ScriptRewrite;
  onSeek?: (seconds: number) => void;
  isHighlighted?: boolean;
}

/** A dedicated line rewrite: verbatim original struck through, new line beneath. */
export function ScriptRewriteCard({ rewrite, onSeek, isHighlighted }: ScriptRewriteCardProps) {
  return (
    <div
      id={`rewrite-${rewrite.lineId}`}
      className={`${row} ${isHighlighted ? 'bg-surface-raised' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Timestamp start={rewrite.timestamp} onSeek={onSeek} />
        {isHighlighted && <span className="app-label">Cited by Coach</span>}
      </div>

      <ScriptDiff before={rewrite.originalTranscript} after={rewrite.rewrittenLine} />

      {rewrite.rationale ? <p className="mt-2 text-fg-muted">{rewrite.rationale}</p> : null}
      {rewrite.deliveryNote ? (
        <p className="mt-1 text-fg-muted">Delivery: {rewrite.deliveryNote}</p>
      ) : null}
    </div>
  );
}

export default FeedbackFixCard;
