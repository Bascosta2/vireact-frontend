import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, MoreHorizontal, Plus } from 'lucide-react';
import { shellPages } from '@/lib/app-nav';
import { useActiveAnalyses } from '@/contexts/ActiveAnalysesContext';
import { useEditorAccess } from '@/lib/editor-access';
import { useAccountsAccess } from '@/lib/accounts-access';
import { useViewBadges } from '@/lib/nav-badges';
import { cn } from '@/lib/utils';

const tabIds = ['home', 'library', 'coach'];

/**
 * Mobile tab bar (under 768 px). 64 px tall plus the device safe area.
 * Keep the 64 px in sync with UserPage's bottom padding and the New page's docked action bar.
 */
function BottomNav() {
  const { pathname } = useLocation();
  const { inProgressCount } = useActiveAnalyses();
  const skills = useEditorAccess() === 'granted';
  const accounts = useAccountsAccess() === 'granted';
  const pages = shellPages(pathname, { skills, accounts });
  const tabs = pages.filter((page) => tabIds.includes(page.id));
  tabs.splice(1, 0, { id: 'new', name: 'New', icon: Plus, href: '/new', to: '/new', active: pathname === '/new' });
  const more = pages.filter((page) => !tabIds.includes(page.id));
  const badges = useViewBadges();
  const [moreOpen, setMoreOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const moreActive = more.some((tab) => tab.active);

  // Close the sheet when the page changes, on Escape, and on a tap outside it.
  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    sheetRef.current?.querySelector('a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!sheetRef.current?.contains(target) && !moreButtonRef.current?.contains(target)) setMoreOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [moreOpen]);

  const tabClass = (active: boolean) =>
    cn(
      'app-focus relative flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-medium',
      active ? 'text-fg' : 'text-fg-subtle hover:text-fg'
    );
  const iconWrap = (active: boolean) =>
    cn('relative flex h-8 w-10 items-center justify-center rounded', active && 'bg-surface-raised');

  return (
    <>
      {moreOpen && <div aria-hidden="true" className="fixed inset-0 z-[190] bg-black/50 md:hidden" />}
      <div
        ref={sheetRef}
        id="more-sheet"
        role="dialog"
        aria-label="More pages"
        aria-modal="false"
        hidden={!moreOpen}
        className="app-panel fixed inset-x-0 z-[195] max-h-[calc(100dvh-8rem)] overflow-y-auto p-2 md:hidden"
        style={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}
      >
        <ul className="mx-auto max-w-lg">
          {more.map((tab) => {
            const Icon = tab.icon;
            const badge = tab.view ? badges[tab.view] : null;
            return (
              <li key={tab.id}>
                <Link
                  to={tab.to}
                  onClick={() => setMoreOpen(false)}
                  aria-current={tab.active ? 'page' : undefined}
                  className={cn(
                    'app-focus app-row flex items-center gap-3 rounded px-3 text-sm font-medium',
                    tab.active ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:text-fg'
                  )}
                >
                  <Icon aria-hidden="true" />
                  <span className="flex-1">{tab.name}</span>
                  {badge && (
                    <span className="tabular inline-flex items-center gap-1 text-xs text-fg-muted">
                      {badge.locked && <Lock aria-hidden="true" />}
                      {badge.text}
                      <span className="sr-only">, {badge.title}</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <nav
        aria-label="Main"
        className="app-chrome app-edge-top fixed bottom-0 left-0 right-0 z-[200] md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto flex h-16 max-w-lg items-stretch px-1">
          {tabs.map((tab) => {
            const active = tab.active;
            const Icon = tab.icon;
            const showBadge = tab.id === 'library' && inProgressCount > 0;
            return (
              <li key={tab.id} className="flex-1">
                <Link to={tab.to} aria-current={active ? 'page' : undefined} className={tabClass(active)}>
                  <span className={iconWrap(active)}>
                    <Icon aria-hidden="true" />
                    {showBadge && (
                      <span aria-hidden="true" className="absolute right-2 top-1 h-2 w-2 rounded-full bg-warning ring-2 ring-canvas" />
                    )}
                  </span>
                  {tab.name}
                  {showBadge && <span className="sr-only">, {inProgressCount} analyzing</span>}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button
              ref={moreButtonRef}
              type="button"
              aria-expanded={moreOpen}
              aria-controls="more-sheet"
              onClick={() => setMoreOpen((open) => !open)}
              className={tabClass(moreActive || moreOpen)}
            >
              <span className={iconWrap(moreActive || moreOpen)}>
                <MoreHorizontal aria-hidden="true" />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

export default BottomNav;
