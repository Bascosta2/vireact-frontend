import type { PostHog } from 'posthog-js';
import { getAttribution } from '@/funnel/attribution';

export type AnalyticsEvent =
  | 'landing_viewed'
  | 'cta_clicked'
  | 'section_viewed'
  | 'faq_opened'
  | 'signup_started'
  | 'signup_completed'
  | 'login_completed'
  | 'pricing_viewed'
  | 'checkout_started'
  | 'quiz_started'
  | 'quiz_step_answered'
  | 'quiz_completed'
  | 'results_viewed'
  | 'hook_copied'
  | 'hook_rewrite_used'
  | 'results_email_captured'
  | 'book_call_clicked'
  | 'analytics_viewed'
  | 'strategy_upgrade_clicked'
  | 'editor_viewed'
  | 'accounts_viewed'
  | 'skills_viewed'
  | 'skill_edit_started'
  | 'skill_selected'
  | 'skills_mode_switched'
  | 'storyboard_requested'
  | 'storyboard_option_selected'
  | 'storyboard_confirmed_clicked'
  | 'storyboard_regenerate_clicked'
  | 'command_bar_opened'
  | 'command_bar_selected'
  | 'shortcut_used'
  | 'notifications_opened'
  | 'home_customize_opened'
  | 'library_view_changed'
  | 'posting_viewed'
  | 'post_now_clicked'
  | 'post_schedule_clicked'
  | 'edit_schedule_clicked'
  | 'edit_style_switched'
  | 'account_connected'
  | 'account_post_linked'
  | 'account_post_unlinked'
  | 'editor_upgrade_clicked'
  | 'edit_change_toggled'
  | 'edit_export_clicked'
  | 'shot_action'
  | 'shots_make_clicked'
  | 'shots_replan_clicked'
  | 'demo_step_clicked';

const MAX_QUEUED_CALLS = 100;

let client: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;
const queue: Array<(posthog: PostHog) => void> = [];

const posthogKey = (): string | undefined =>
  (import.meta.env.VITE_POSTHOG_KEY as string | undefined) || undefined;

/** Runs now if PostHog is loaded, queues while it loads, and drops calls when analytics is off. */
const withClient = (fn: (posthog: PostHog) => void): void => {
  if (client) {
    fn(client);
    return;
  }
  if (loading && queue.length < MAX_QUEUED_CALLS) queue.push(fn);
};

const OPT_OUT_KEY = 'vireact_analytics_off';

/** The browser's Global Privacy Control signal (Privacy Policy section 13 promises to honor it). */
export const privacySignalOn = (): boolean =>
  typeof navigator !== 'undefined' && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** The visitor turned analytics off on the Cookies Preferences page (kept in this browser). */
export const analyticsOptedOut = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
};

/** Analytics and session recordings are off when the visitor opted out or the browser sends GPC. */
export const analyticsOff = (): boolean => analyticsOptedOut() || privacySignalOn();

/** Turns analytics and session recordings off or back on in this browser. */
export const setAnalyticsOptOut = (off: boolean): void => {
  try {
    if (off) window.localStorage.setItem(OPT_OUT_KEY, '1');
    else window.localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    // Storage blocked: the choice cannot be remembered, but it still applies to this page.
  }
  if (off) {
    queue.length = 0;
    client?.opt_out_capturing();
    return;
  }
  if (privacySignalOn()) return;
  if (client) client.opt_in_capturing();
  else initAnalytics();
};

/** Lazy-loads posthog-js only when VITE_POSTHOG_KEY is set and analytics is not off; otherwise every call is a no-op. */
export const initAnalytics = (): void => {
  const key = posthogKey();
  if (loading || typeof window === 'undefined' || !key || analyticsOff()) return;
  // Calls made before the library loads are queued (see withClient), so loading can wait until after
  // the page's own load event without losing events; this keeps the 100KB+ SDK off the first-paint path.
  loading = afterPageLoad()
    .then(() => import('posthog-js'))
    .then(({ default: posthog }) => {
      posthog.init(key, {
        // Our own subdomain proxies PostHog (fewer events lost to ad blockers); ui_host keeps PostHog's links working.
        api_host: (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://t.vireact.io',
        ui_host: 'https://us.posthog.com',
        person_profiles: 'identified_only',
        autocapture: false,
        capture_pageview: false,
        // Session replay. Everything typed into inputs is masked (emails, chat drafts); passwords always are.
        disable_session_recording: false,
        session_recording: { maskAllInputs: true },
      });
      // Turned off while the library was loading, or switched back on after an earlier opt-out.
      if (analyticsOff()) {
        posthog.opt_out_capturing();
        queue.length = 0;
      } else if (posthog.has_opted_out_capturing()) {
        posthog.opt_in_capturing();
      }
      client = posthog;
      queue.splice(0).forEach((fn) => fn(posthog));
      return posthog;
    })
    .catch(() => {
      queue.length = 0;
      return null;
    });
};

/** Resolves shortly after window `load`, preferring an idle moment. */
const afterPageLoad = (): Promise<void> =>
  new Promise((resolve) => {
    const idle = () => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => resolve(), { timeout: 3000 });
      else setTimeout(resolve, 1000);
    };
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
  });

/** Pass `beforeUnload: true` when a full page navigation follows immediately. */
export const track = (
  event: AnalyticsEvent,
  properties: Record<string, unknown> = {},
  options: { beforeUnload?: boolean } = {}
): void => {
  withClient((posthog) =>
    posthog.capture(
      event,
      properties,
      options.beforeUnload ? { transport: 'sendBeacon', send_instantly: true } : undefined
    )
  );
};

/** Pageview for the current route; called on every route change. */
export const page = (path: string = typeof window === 'undefined' ? '' : window.location.pathname): void => {
  withClient((posthog) => posthog.capture('$pageview', { path }));
};

/** Identify by internal user id only; never pass email or name. */
export const identify = (userId: string | null | undefined): void => {
  if (!userId) return;
  withClient((posthog) => {
    if (posthog.get_distinct_id() === userId) return;
    const attribution = getAttribution();
    posthog.identify(userId, undefined, attribution ? { initial_attribution: attribution } : undefined);
  });
};

/** Links an earlier anonymous id (e.g. a funnel session id) to the current distinct id. */
export const alias = (aliasId: string | null | undefined): void => {
  if (!aliasId) return;
  withClient((posthog) => posthog.alias(aliasId));
};

export const resetAnalytics = (): void => {
  withClient((posthog) => posthog.reset());
};
