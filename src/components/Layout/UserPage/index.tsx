import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { AppTopBar } from '@/components/UI/modern-sidebar';
import BottomNav from '@/components/Header/UserHeader/BottomNav';
import { useSubscription } from '@/redux/hooks/use-subscription';
import VerifyEmailBanner from '@/components/VerifyEmailBanner';
import { cn } from '@/lib/utils';

const PAYMENT_FAILED_BANNER_DISMISS_KEY = 'vireact_payment_failed_banner_dismissed';

interface UserPageProps {
  children: React.ReactNode;
  className?: string;
  mainClassName?: string;
  showHeader?: boolean;
  showBottomNav?: boolean;
  /** Pages with their own top bar on mobile (the video page) turn the shared one off. */
  showMobileTopBar?: boolean;
}

function UserPage({
  children,
  className = '',
  mainClassName = '',
  showHeader = true,
  showBottomNav = true,
  showMobileTopBar = true
}: UserPageProps) {
  const { paymentFailed } = useSubscription();
  const [bannerDismissed, setBannerDismissed] = useState(
    () => typeof sessionStorage !== 'undefined' && sessionStorage.getItem(PAYMENT_FAILED_BANNER_DISMISS_KEY) === '1'
  );

  const dismissPaymentBanner = useCallback(() => {
    sessionStorage.setItem(PAYMENT_FAILED_BANNER_DISMISS_KEY, '1');
    setBannerDismissed(true);
  }, []);

  return (
    // h-dvh (not 100vh) so mobile browser toolbars can't push content under the fixed tab bar.
    <div className={cn('app-root flex h-dvh w-full overflow-hidden bg-canvas', className)}>
      <a
        href="#main-content"
        className="app-focus sr-only z-[400] rounded-lg bg-surface-raised px-4 py-2 text-sm text-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {showHeader && <AppTopBar showOnMobile={showMobileTopBar} />}
        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            'relative z-10 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain outline-none',
            showBottomNav && 'pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0',
            mainClassName
          )}
          style={{ scrollPaddingBottom: 'calc(140px + env(safe-area-inset-bottom))' }}
        >
          <VerifyEmailBanner />
          {paymentFailed && !bannerDismissed && (
            <div
              className="sticky top-0 z-20 flex flex-col gap-2 border-b border-warning/30 bg-surface-raised px-4 py-3 text-sm text-fg sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <p className="pr-8 sm:pr-0">
                Your last payment failed. Update your payment method to keep your plan active.{' '}
                <Link to="/settings?tab=plan" className="app-focus rounded font-medium text-accent underline underline-offset-2">
                  Open plan settings
                </Link>{' '}
                or{' '}
                <Link to="/subscription-plans" className="app-focus rounded font-medium text-accent underline underline-offset-2">
                  manage your plan
                </Link>
                .
              </p>
              <button
                type="button"
                onClick={dismissPaymentBanner}
                className="app-focus absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-white/10 sm:static"
                aria-label="Dismiss payment warning"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {/* Chat owns its mobile bar and fills the flex workspace. Other pages already supply
              gutters on their outer element; remove those where the shell supplies them. */}
          {showMobileTopBar ? (
            <div className="mx-auto box-content max-w-[var(--app-width)] px-4 [&>.max-w-6xl]:max-w-none [&>.px-4]:px-0">
              {children}
            </div>
          ) : children}
        </main>

        {showBottomNav && <BottomNav />}
      </div>
    </div>
  );
}

export default UserPage;
