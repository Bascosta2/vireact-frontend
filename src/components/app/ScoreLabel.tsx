import { cn } from '@/lib/utils';
import { scoreTone, scoreWord } from '@/lib/video-file';

const colors = { success: 'text-success', warning: 'text-warning', danger: 'text-danger' };

export function ScoreLabel({ score, className }: { score: number; className?: string }) {
  const value = Math.round(score);
  return (
    <span className={cn('tabular inline-flex items-baseline gap-1 whitespace-nowrap font-semibold', colors[scoreTone(value)], className)}>
      {value} <span className="text-xs font-medium">{scoreWord(value)}</span>
    </span>
  );
}
