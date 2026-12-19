import type { ScriptBeat } from '@/api/video';
import { formatDuration } from '@/lib/video-file';

const columns = ['Time', 'Say', 'On-screen text', 'Shot'] as const;

export function ScriptTable({ beats, onSeek }: { beats: ScriptBeat[]; onSeek?: (seconds: number) => void }) {
    return (
        <div className="@container min-w-0">
            <table aria-label="Script" className="app-table table-fixed text-left [overflow-wrap:anywhere] @max-xl:block">
                <thead className="@max-xl:sr-only">
                    <tr>
                        {columns.map(label => (
                            <th key={label} scope="col" className={label === 'Time' ? 'w-28' : undefined}>{label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="@max-xl:block">
                    {beats.map((beat, index) => {
                        const time = `${formatDuration(beat.tStart)}–${formatDuration(beat.tEnd)}`;
                        const cells = [
                            onSeek ? (
                                <button type="button" onClick={() => onSeek(beat.tStart)}
                                    title="Jump to this moment in your video" className="tabular text-xs underline underline-offset-4">{time}</button>
                            ) : <span className="tabular text-xs">{time}</span>,
                            beat.say, beat.onScreenText, beat.visual,
                        ];
                        return (
                            <tr key={`${beat.tStart}-${index}`} className="app-row align-top @max-xl:block @max-xl:py-2">
                                {columns.map((label, i) => (
                                    <td key={label} className="@max-xl:grid @max-xl:h-auto @max-xl:grid-cols-[6.5rem_minmax(0,1fr)] @max-xl:gap-2 @max-xl:px-0 @max-xl:py-1">
                                        <span aria-hidden className="app-label @xl:hidden">{label}</span>
                                        <span>{cells[i] || '—'}</span>
                                    </td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
