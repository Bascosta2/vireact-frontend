import { BarChart3, Clapperboard, FileBarChart, Home, Library, Link2, MessageSquare, ScrollText, Settings, type LucideIcon } from 'lucide-react';

export interface AppNavItem {
  id: string;
  name: string;
  icon: LucideIcon;
  href: string;
}

export interface AppNavSection {
  id: string;
  /** Small heading above the group; null for the top group. */
  label: string | null;
  items: AppNavItem[];
}

/** The three views of one analysed video. Navigation follows the current (or latest) video. */
export type VideoViewId = 'report' | 'coach' | 'scripts';

/** Path suffix of each view on a video page: /videos/:id, /videos/:id/coach, /videos/:id/scripts. */
export const VIDEO_VIEW_SUFFIX: Record<VideoViewId, string> = { report: '', coach: '/coach', scripts: '/scripts' };

/** Entry points that pick a video for the person, then open that view. */
export const VIDEO_HUB_PATH: Record<VideoViewId, string> = { report: '/reports', coach: '/coach', scripts: '/scripts' };

export function videoViewForHub(href: string): VideoViewId | undefined {
  return (Object.keys(VIDEO_HUB_PATH) as VideoViewId[]).find((view) => VIDEO_HUB_PATH[view] === href);
}

/** Grouped by what the creator is doing: making something, reviewing what Vireact found, growing. */
export const APP_NAV_SECTIONS: AppNavSection[] = [
  { id: 'main', label: null, items: [{ id: 'home', name: 'Home', icon: Home, href: '/dashboard' }] },
  {
    id: 'create',
    label: 'Create',
    items: [
      { id: 'scripts', name: 'Scripts', icon: ScrollText, href: VIDEO_HUB_PATH.scripts },
      // The Skills Editor stands in for the Editor tab; the classic editor stays at /editor (linked from it).
      { id: 'skills', name: 'Skills Editor', icon: Clapperboard, href: '/skills' },
    ],
  },
  {
    id: 'review',
    label: 'Review',
    items: [
      { id: 'library', name: 'Library', icon: Library, href: '/videos' },
      { id: 'report', name: 'Feedback Reports', icon: FileBarChart, href: VIDEO_HUB_PATH.report },
      { id: 'coach', name: 'Personal Video Coach', icon: MessageSquare, href: VIDEO_HUB_PATH.coach },
    ],
  },
  {
    id: 'grow',
    label: 'Grow',
    items: [
      { id: 'analytics', name: 'Analytics', icon: BarChart3, href: '/analytics' },
      { id: 'accounts', name: 'Accounts', icon: Link2, href: '/accounts' },
    ],
  },
];

/** Beta pages are only shown to accounts that have them. */
export const BETA_NAV_IDS = ['skills', 'accounts'] as const;

/** Settings sits in the account menu, next to Log out. */
export const SETTINGS_NAV_ITEM: AppNavItem = { id: 'settings', name: 'Settings', icon: Settings, href: '/settings' };

/** Every destination in section order. */
export const APP_NAV_ITEMS: AppNavItem[] = [...APP_NAV_SECTIONS.flatMap((s) => s.items), SETTINGS_NAV_ITEM];

const shellOrder = ['home', 'library', 'report', 'coach', 'scripts', 'skills', 'analytics', 'accounts', 'settings'];
const shellItems = [...APP_NAV_ITEMS].sort((a, b) => shellOrder.indexOf(a.id) - shellOrder.indexOf(b.id));

export interface ShellPage extends AppNavItem {
  view?: VideoViewId;
  to: string;
  active: boolean;
}

/** One set of links for the top bar, compact menu and mobile tabs. */
export function shellPages(pathname: string, access: { skills: boolean; accounts: boolean }): ShellPage[] {
  return shellItems
    .filter(({ id }) => (id === 'skills' || id === 'accounts' ? access[id] : true))
    .map((item): ShellPage => {
      const view = videoViewForHub(item.href);
      return {
        ...item,
        name: item.id === 'report' ? 'Reports' : item.id === 'coach' ? 'Coach' : item.name,
        view,
        to: view ? videoViewHref(pathname, view) : item.href,
        active: isNavActive(pathname, item.href),
      };
    });
}

const VIDEO_PAGE = /^\/videos\/([^/]+)(?:\/(coach|scripts))?\/?$/;

/** The video and view of a video page (/videos/:id[/coach|/scripts]), or null on any other page. */
export function parseVideoPath(pathname: string): { videoId: string; view: VideoViewId } | null {
  const match = VIDEO_PAGE.exec(pathname);
  if (!match) return null;
  const view: VideoViewId = match[2] === 'coach' ? 'coach' : match[2] === 'scripts' ? 'scripts' : 'report';
  return { videoId: match[1], view };
}

/**
 * Where a view link goes: the same video when one is open (switching Coach to Scripts keeps the
 * video), otherwise the hub page, which opens the last or latest analysed video.
 */
export function videoViewHref(pathname: string, view: VideoViewId): string {
  const current = parseVideoPath(pathname);
  if (current) return `/videos/${current.videoId}${VIDEO_VIEW_SUFFIX[view]}`;
  return VIDEO_HUB_PATH[view];
}

export function isNavActive(pathname: string, href: string): boolean {
  const onVideo = parseVideoPath(pathname);
  const view = videoViewForHub(href);
  if (view) return pathname === href || onVideo?.view === view;
  if (href === '/editor') return pathname === '/editor' || pathname.startsWith('/editor/');
  if (href === '/skills') return pathname === '/skills' || pathname.startsWith('/skills/') || pathname === '/editor' || pathname.startsWith('/editor/');
  if (href === '/analytics') return pathname === '/analytics' || pathname.startsWith('/analytics/');
  if (href === '/videos') return pathname === '/videos' || (pathname.startsWith('/videos/') && !onVideo);
  if (href === '/settings') return pathname === '/settings' || pathname === '/profile' || pathname.startsWith('/subscription');
  return pathname === href;
}
