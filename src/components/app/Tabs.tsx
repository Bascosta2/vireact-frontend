import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type TabDef<T extends string> = { id: T; label: string };

/** WAI-ARIA tabs: arrow keys, Home and End move between tabs; only the active tab is in the tab order. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  side = false,
  children,
}: {
  tabs: TabDef<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  side?: boolean;
  children: ReactNode;
}) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next =
      e.key === 'ArrowRight' || (side && e.key === 'ArrowDown') ? (index === last ? 0 : index + 1)
      : e.key === 'ArrowLeft' || (side && e.key === 'ArrowUp') ? (index === 0 ? last : index - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null;
    if (next == null) return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div className={side ? 'grid min-w-0 items-start gap-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8' : undefined}>
      <div
        role="tablist"
        aria-label={label}
        aria-orientation={side ? 'vertical' : 'horizontal'}
        className={cn('flex flex-wrap gap-1', side && 'md:flex-col')}
      >
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-selected={value === t.id}
            aria-controls={`${base}-panel`}
            tabIndex={value === t.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'app-focus h-8 whitespace-nowrap rounded px-3 text-sm font-semibold transition-colors duration-150',
              side && 'text-left',
              value === t.id
                ? 'bg-surface-raised text-fg'
                : 'text-fg-muted hover:bg-white/[0.04] hover:text-fg'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${value}`} tabIndex={0} className={cn('min-w-0 outline-none', !side && 'pt-6')}>
        {children}
      </div>
    </div>
  );
}
