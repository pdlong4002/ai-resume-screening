import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import { useAuthStore, useLanguageStore } from '../store';
import { Avatar, cn, IconButton, Logo } from '../ui';
import { avatarSrc } from '../utils';
import { LanguageToggle } from './LanguageToggle';
import { NotificationBell } from './NotificationBell';

export type TopbarProps = {
  onOpenMobileNav: () => void;
  onLogout: () => void;
};

/** Menu tài khoản: bấm ra ngoài hoặc Esc thì đóng, focus quay về nút. */
function AccountMenu({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuthStore();
  const { t } = useLanguageStore();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const roleLabel =
    user?.role === 'RECRUITER' ? t.nav.recruiterRole : user?.role === 'ADMIN' ? t.nav.adminRole : t.nav.candidateRole;

  const itemClass =
    'flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-control px-3 text-left text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-100 hover:text-brand-900';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={t.ui.accountMenu}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 cursor-pointer items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-brand-50"
      >
        <Avatar name={user?.fullName} src={avatarSrc(user?.avatarUrl)} size="md" />
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="max-w-40 truncate text-sm font-bold text-ink">{user?.fullName}</span>
          <span className="text-xs text-muted">{roleLabel}</span>
        </span>
        <ChevronDown className={cn('size-4 text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-40 mt-2 w-60 rounded-card border border-line bg-surface p-1.5 shadow-popover"
        >
          <div className="border-b border-line px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-bold text-ink">{user?.fullName}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <div className="flex flex-col pt-1.5">
            <Link to="/settings" onClick={() => setOpen(false)} className={itemClass}>
              <Settings className="size-4" aria-hidden="true" />
              {t.nav.settings}
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className={cn(itemClass, 'hover:bg-danger-50 hover:text-danger-700')}
            >
              <LogOut className="size-4" aria-hidden="true" />
              {t.nav.logout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Thanh trên cùng (U3): menu mobile bên trái, ngôn ngữ + tài khoản bên phải. */
export function Topbar({ onOpenMobileNav, onLogout }: TopbarProps) {
  const { t } = useLanguageStore();
  const { user } = useAuthStore();
  // N5: ứng viên nhận thông báo đổi bước / offer; N18: recruiter (và ADMIN chủ tin) nhận thông báo ứng viên trả lời offer
  const showNotifications = user != null;
  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2">
        <IconButton
          label={t.ui.openMenu}
          icon={<Menu className="size-5" aria-hidden="true" />}
          onClick={onOpenMobileNav}
          className="lg:hidden"
        />
        <Logo size="md" className="lg:hidden" />
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <LanguageToggle />
        {showNotifications && <NotificationBell />}
        <AccountMenu onLogout={onLogout} />
      </div>
    </header>
  );
}

export default Topbar;
