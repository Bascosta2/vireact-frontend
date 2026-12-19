type Block = { kind: 'ol' | 'ul' | 'p'; lines: string[]; start?: number };

/** Stored replies include both inline lists and older feature-by-feature critiques. */
function adviceBlocks(text: string) {
    const blocks: Block[] = [];
    const lines = text
        .replace(/:\s+(?=1[.)]\s)/g, ':\n')
        .replace(/^(1[.)]\s+.*)$/gm, line => line.replace(/\s+(?=\d{1,2}[.)]\s+)/g, '\n'))
        .split('\n');
    for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        const match = /^(?:(\d{1,2})[.)]|[-•*])\s+(.+)$/.exec(line);
        const kind = !match ? 'p' : match[1] ? 'ol' : 'ul';
        const previous = blocks.at(-1);
        const body = match?.[2] ?? line;
        if (kind !== 'p' && previous?.kind === kind) previous.lines.push(body);
        else blocks.push({ kind, lines: [body], start: match?.[1] ? Number(match[1]) : undefined });
    }
    return blocks;
}

function Advice({ text }: { text: string }) {
    return adviceBlocks(text).map(({ kind, lines, start }, i) => {
        if (kind === 'p') return <p key={i}>{lines[0]}</p>;
        const items = lines.map((line, j) => <li key={j}>{line}</li>);
        return kind === 'ol'
            ? <ol key={i} start={start === 1 ? undefined : start} className="list-decimal space-y-2 pl-6">{items}</ol>
            : <ul key={i} className="list-disc space-y-2 pl-6">{items}</ul>;
    });
}

const feature = /\b(Hook|Pacing|Audio|Views Predictor|Advanced Analytics|Caption)\s*[—–-]?\s*What's wrong:\s*/gi;

export function CoachMessage({ text }: { text: string }) {
    // Split on the captured name so each legacy section keeps its own critique and advice.
    const [intro, ...sections] = text.replace(/\*\*/g, '').split(feature);
    return (
        <div className="app-reading space-y-3">
            <Advice text={intro} />
            {sections.map((name, i) => {
                if (i % 2) return null;
                const [critique, suggestions] = sections[i + 1].split(/Suggestions to improve:\s*/i);
                return (
                    <div key={i} className="space-y-2">
                        <h3>{name}</h3>
                        <Advice text={critique} />
                        {suggestions && (
                            <>
                                <p className="app-label">What to do</p>
                                <Advice text={suggestions.replace(/\s+-\s+/g, '\n- ')} />
                            </>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
