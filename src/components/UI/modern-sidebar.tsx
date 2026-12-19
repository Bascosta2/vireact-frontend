import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, Clapperboard, Loader2, Lock, Menu, Plus, Search } from 'lucide-react';
import { useActiveAnalyses } from '@/contexts/ActiveAnalysesContext';
import { useCommands, commandKeyLabel } from '@/contexts/command-context';
import { AccountMenu } from '@/components/Layout/UserPage/AccountMenu';
import { NotificationsBell } from '@/components/app/NotificationsBell';
import { Popover } from '@/components/app/Popover';
import { useQuota } from '@/hooks/useQuota';
import { APP_COMMANDS } from '@/lib/app-commands';
import { shellPages } from '@/lib/app-nav';
import { useViewBadges } from '@/lib/nav-badges';
import { useEditorAccess } from '@/lib/editor-access';
import { useAccountsAccess } from '@/lib/accounts-access';
import { cn } from '@/lib/utils';

const iconButton = 'app-focus relative inline-flex size-8 items-center justify-center rounded text-fg-muted hover:bg-surface-raised hover:text-fg';
const panel = 'app-panel w-64 max-h-[calc(100dvh-8rem)] overflow-y-auto shadow-none';

function CreateActions() {
  const { allowed } = useCommands();
  const { pathname } = useLocation();
  return (
    <div className="flex items-center">
      <Link
        to="/new"
        aria-current={pathname === '/new' ? 'page' : undefined}
        className="app-quiet hidden h-8 items-center gap-1.5 rounded-r-none border-r-0 px-2.5 font-medium sm:inline-flex"
      >
        <Plus aria-hidden="true" /> New analysis
      </Link>
      <Popover
        label="More things to create"
        className="max-sm:static"
        buttonClassName="app-quiet flex size-8 items-center justify-center sm:rounded-l-none"
        panelClassName={cn(panel, 'max-sm:right-4')}
        trigger={() => (
          <>
            <Plus aria-hidden="true" className="sm:hidden" />
            <ChevronDown aria-hidden="true" className="hidden sm:block" />
          </>
        )}
      >
        {(close) => APP_COMMANDS.filter((c) => c.group === 'create' && allowed(c)).map((c) => {
          const Icon = c.id === 'story' ? Clapperboard : c.icon;
          return (
            <Link key={c.id} to={c.href} onClick={close} className="app-row flex items-center gap-3 rounded px-3">
              <Icon aria-hidden="true" />
              {c.label}
              {c.shortcut && <kbd className="ml-auto text-xs text-fg-muted">{c.shortcut}</kbd>}
            </Link>
          );
        })}
      </Popover>
    </div>
  );
}

function Allowance() {
  const { used, limit, loaded } = useQuota();
  if (!loaded) return null;
  const label = limit == null ? `${used} analyses used, unlimited plan` : `${used} of ${limit} analyses used`;
  return (
    <Link
      to="/settings?tab=plan"
      title={label}
      aria-label={`${label}, open plan settings`}
      className="tabular hidden h-8 items-center rounded px-1 text-xs whitespace-nowrap text-fg-muted hover:bg-surface-raised hover:text-fg min-[380px]:inline-flex sm:px-2"
    >
      {used} / {limit ?? '∞'}
    </Link>
  );
}

export function AppTopBar({ showOnMobile }: { showOnMobile: boolean }) {
  const { pathname } = useLocation();
  const { inProgressCount } = useActiveAnalyses();
  const { openPalette } = useCommands();
  const skills = useEditorAccess() === 'granted';
  const accounts = useAccountsAccess() === 'granted';
  const badges = useViewBadges();
  const pages = shellPages(pathname, { skills, accounts });
  const primary = pages.filter((p) => p.id !== 'settings' && p.id !== 'accounts');
  const accountPages = pages.filter((p) => p.id === 'settings' || p.id === 'accounts');

  const links = (close?: () => void) => primary.map(({ id, name, to, active, view, icon: Icon }) => {
    const badge = view ? badges[view] : null;
    return (
      <Link
        key={id}
        to={to}
        onClick={close}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center rounded font-medium',
          close ? 'app-row gap-3 px-3' : 'h-8 gap-1 px-2',
          active ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:bg-surface-raised hover:text-fg'
        )}
      >
        {close && <Icon aria-hidden="true" />}
        {name}
        {badge && (
          <span className="tabular inline-flex items-center gap-1 text-xs text-fg-muted" title={badge.title}>
            {badge.locked && <Lock aria-hidden="true" />}
            {badge.text}
            <span className="sr-only">, {badge.title}</span>
          </span>
        )}
        {id === 'library' && inProgressCount > 0 && (
          <span className="tabular inline-flex items-center gap-1 text-xs text-warning">
            <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />
            {inProgressCount}<span className="sr-only"> analyzing</span>
          </span>
        )}
      </Link>
    );
  });

  return (
    <header className={cn(
      'app-chrome app-edge-bottom sticky top-0 z-40 flex h-[calc(48px+env(safe-area-inset-top))] shrink-0 items-center px-2 pt-[env(safe-area-inset-top)] sm:gap-2 sm:px-4',
      !showOnMobile && 'max-md:hidden'
    )}>
      <Popover
        label="Browse pages"
        side="bottom-start"
        className="min-[1200px]:hidden"
        buttonClassName={iconButton}
        panelClassName={panel}
        trigger={() => <Menu aria-hidden="true" />}
      >
        {(close) => <nav aria-label="Pages">{links(close)}</nav>}
      </Popover>
      <Link to="/dashboard" aria-label="Vireact home" className="app-wordmark flex items-center rounded px-1">VIREACT</Link>
      <span className="hidden h-5 w-px bg-control min-[1200px]:block" aria-hidden="true" />
      <nav aria-label="Pages" className="hidden items-center gap-0.5 whitespace-nowrap min-[1200px]:flex">{links()}</nav>
      <button
        type="button"
        onClick={() => openPalette()}
        aria-label="Search"
        aria-keyshortcuts="Control+k Meta+k"
        className="ml-auto inline-flex size-8 items-center justify-center gap-2 rounded text-fg-muted hover:bg-surface-raised hover:text-fg md:w-auto md:border md:border-control md:bg-surface md:px-2"
      >
        <Search aria-hidden="true" />
        <span className="hidden md:inline">Search</span>
        <kbd className="hidden text-xs text-fg-subtle md:inline">{commandKeyLabel()}</kbd>
      </button>
      <Allowance />
      <NotificationsBell
        className="max-sm:static max-sm:[&>div]:right-4 [&>div]:max-h-[calc(100dvh-8rem)] [&>div]:overflow-y-auto [&>div]:shadow-none [&_.tabular]:text-xs"
        buttonClassName={iconButton}
        renderTrigger={(unread) => (
          <>
            <Bell aria-hidden="true" />
            {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 size-1.5 rounded-full bg-accent" />}
          </>
        )}
      />
      <CreateActions />
      <AccountMenu pages={accountPages} />
    </header>
  );
}
