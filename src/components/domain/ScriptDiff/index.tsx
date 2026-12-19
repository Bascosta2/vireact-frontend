/**
 * Script diff: the original line struck through, the replacement line beneath it.
 *
 * Replaces the old "paragraph of advice" presentation — the creator reads the
 * bottom line straight off the screen.
 */

interface ScriptDiffProps {
  /** Verbatim existing content. Omit when the fix adds content where none existed. */
  before?: string | null;
  /** Literal replacement content. */
  after: string;
  /** Label for the replacement, e.g. 'Say this instead' or 'Add this overlay'. */
  afterLabel?: string;
  beforeLabel?: string;
}

function ScriptDiff({ before, after, beforeLabel = 'Currently', afterLabel = 'Say this instead' }: ScriptDiffProps) {
  if (!after) return null;

  return (
    <div className="mt-2 space-y-2">
      {before ? (
        <div>
          <p className="app-label">{beforeLabel}</p>
          <p className="text-fg-muted"><del>{before}</del></p>
        </div>
      ) : null}
      <div>
        <p className="app-label">{afterLabel}</p>
        <p className="app-reading">{after}</p>
      </div>
    </div>
  );
}

export default ScriptDiff;
