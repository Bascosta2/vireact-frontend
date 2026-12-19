import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Film, Search } from 'lucide-react';
import type { Video } from '@/api/video';
import { formatAppDate, formatDuration, videoName } from '@/lib/video-file';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { cn } from '@/lib/utils';

function Thumb({ video }: { video: Video }) {
  const [broken, setBroken] = useState(false);
  if (video.thumbnailUrl && !broken) {
    return (
      <img
        src={video.thumbnailUrl}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className="h-11 w-8 shrink-0 rounded-md border border-line object-cover"
      />
    );
  }
  return (
    <span aria-hidden="true" className="flex h-11 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-raised">
      <Film className="text-fg-muted" />
    </span>
  );
}

/**
 * The video title in the video page header, which opens a list of the person's analysed videos.
 * A listbox with search (from 7 videos), arrow keys, Enter and Escape.
 */
export function VideoSwitcher({ current, videos, onSelect }: { current: Video; videos: Video[]; onSelect: (videoId: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const searchable = videos.length > 6;

  const items = useMemo(() => {
    const rows = videos.map((v) => ({ video: v, title: videoName(v) }));
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.title.toLowerCase().includes(q)) : rows;
  }, [videos, query]);

  const openList = () => {
    setQuery('');
    setActive(Math.max(0, videos.findIndex((v) => v._id === current._id)));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (videoId: string) => {
    close();
    if (videoId !== current._id) onSelect(videoId);
  };

  // Focus the search (or the list) on open; close on a click outside.
  useEffect(() => {
    if (!open) return;
    (searchable ? searchRef.current : listRef.current)?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the highlighted row in view while moving with the keyboard.
  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      choose(items[active].video._id);
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  const currentTitle = videoName(current);
  const activeId = items[active] ? `${listId}-${items[active].video._id}` : undefined;

  return (
    <div ref={rootRef} className="relative min-w-0 max-w-full">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`Video: ${currentTitle}. Switch video`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openList();
          }
        }}
        className={cn(
          'app-title flex min-w-0 max-w-full items-center gap-1 rounded text-left text-fg',
          open ? 'bg-surface-raised' : 'hover:bg-surface'
        )}
      >
        <span className="truncate">{currentTitle}</span>
        <ChevronDown
          className={cn('text-fg-muted', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          onKeyDown={onKeyDown}
          className={cn(
            'app-panel z-50 overflow-hidden border-control',
            'fixed inset-x-3 top-[calc(env(safe-area-inset-top)+3.25rem)] lg:absolute lg:inset-x-auto lg:left-0 lg:top-full lg:mt-2 lg:w-[26rem]'
          )}
        >
          <div className="flex items-center justify-between px-4 pb-2 pt-3">
            <p className="app-label">Your analyzed videos</p>
            <span className="tabular text-xs text-fg-subtle">{videos.length}</span>
          </div>

          {searchable && (
            <div className="px-3 pb-2">
              <label className="app-input flex items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder="Find a video"
                  aria-label="Find a video"
                  aria-controls={listId}
                  aria-activedescendant={activeId}
                  className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
                />
              </label>
            </div>
          )}

          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label="Switch video"
            aria-activedescendant={searchable ? undefined : activeId}
            className="max-h-[min(calc(100dvh-14rem),26rem)] overflow-y-auto overscroll-contain px-2 pb-2 outline-none [scrollbar-width:thin]"
          >
            {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-fg-subtle">No video matches "{query}"</li>}
            {items.map(({ video, title }, index) => {
              const selected = video._id === current._id;
              const highlighted = index === active;
              const score = video.viralityScore;
              const meta = [formatAppDate(video.createdAt), formatDuration(video.duration)].filter(Boolean).join(' · ');
              return (
                <li
                  key={video._id}
                  id={`${listId}-${video._id}`}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(video._id)}
                  className={cn(
                    'app-row flex cursor-pointer items-center gap-2 px-2 py-2',
                    highlighted && 'bg-surface-raised'
                  )}
                >
                  <Thumb video={video} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-sm', selected ? 'font-semibold text-fg' : 'font-medium text-fg/90')}>{title}</span>
                    {meta && <span className="tabular block truncate text-xs text-fg-subtle">{meta}</span>}
                  </span>
                  {score != null && <ScoreLabel score={score} />}
                  <Check className={cn('text-fg-muted', selected ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
