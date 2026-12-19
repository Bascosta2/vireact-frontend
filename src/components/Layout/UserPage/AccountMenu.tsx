import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CreditCard, LogOut } from 'lucide-react';
import { Popover } from '@/components/app/Popover';
import { UsageMeter } from '@/components/app/UsageMeter';
import ConfirmationModal from '@/components/UI/ConfirmationModal';
import { useLogout } from '@/hooks/useLogout';
import { formatResetDate, useQuota } from '@/hooks/useQuota';
import type { ShellPage } from '@/lib/app-nav';
import { cn } from '@/lib/utils';
import { useUser } from '@/redux/hooks/use-user';

const row = 'app-row flex w-full items-center gap-3 rounded px-3 text-sm';

export function AccountMenu({ pages }: { pages: ShellPage[] }) {
  const { name, email } = useUser();
  const { plan, loaded, limit, resetsOn } = useQuota();
  const { logout } = useLogout();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const displayName = name?.trim() || email?.split('@')[0] || 'Your account';
  // UsageMeter already includes the period or trial end for limited plans.
  const unlimitedReset = loaded && limit == null ? formatResetDate(resetsOn) : null;

  return (
    <>
      <Popover
        label={`Account menu for ${displayName}`}
        buttonClassName="flex size-8 items-center justify-center rounded"
        panelClassName="app-panel max-h-[calc(100dvh-8rem)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto shadow-none"
        trigger={() => (
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded bg-surface-raised font-medium">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
      >
        {(close) => (
          <>
            <div className="px-3 py-2">
              <p className="truncate font-medium">{displayName}</p>
              {email && <p className="truncate text-xs text-fg-muted">{email}</p>}
              {plan && <p className="mt-1 text-xs text-fg-muted">{plan.charAt(0).toUpperCase() + plan.slice(1)} plan</p>}
            </div>
            <UsageMeter className="mb-1" />
            {unlimitedReset && <p className="px-3 pb-2 text-xs text-fg-muted">Resets {unlimitedReset}</p>}
            {pages.map(({ id, name, to, active, icon: Icon }) => (
              <Link
                key={id}
                to={to}
                onClick={close}
                aria-current={active ? 'page' : undefined}
                className={cn(row, active && 'bg-surface-raised text-fg')}
              >
                <Icon aria-hidden="true" /> {name}
              </Link>
            ))}
            <Link to="/settings?tab=plan" onClick={close} className={row}>
              <CreditCard aria-hidden="true" /> Plan and billing
            </Link>
            <button type="button" className={row} onClick={() => { close(); setConfirmOpen(true); }}>
              <LogOut aria-hidden="true" /> Log out
            </button>
          </>
        )}
      </Popover>
      {confirmOpen && createPortal(
        <ConfirmationModal
          isOpen
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            logout();
          }}
          title="Log out?"
          message="You'll need to sign in again to see your videos."
          confirmText="Log out"
          cancelText="Cancel"
        />,
        document.body
      )}
    </>
  );
}
