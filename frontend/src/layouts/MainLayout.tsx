import React, { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore, useLanguageStore } from '../store';
import { authService } from '../services';
import { TOAST_MESSAGES } from '../constants';
import { PageFallback } from '../common';
import { Drawer, cn } from '../ui';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { candidateNav, recruiterNav, adminNav } from './navigation';

const COLLAPSED_KEY = 'screenly.sidebarCollapsed';

/** Trạng thái thu gọn là tiện ích riêng của từng trình duyệt; localStorage lỗi (chế độ riêng tư) thì bỏ qua. */
const readCollapsed = (): boolean => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
};

const writeCollapsed = (value: boolean) => {
  try {
    localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0');
  } catch {
    // bỏ qua: chỉ là tùy chọn hiển thị
  }
};

/**
 * Khung app (U3): rộng hết màn hình, nền phẳng, không còn khung kính/nền mờ.
 * Desktop: sidebar cố định bên trái (thu gọn được). Mobile: sidebar mở thành ngăn kéo từ nút menu.
 */
export const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { t } = useLanguageStore();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sections =
    user?.role === 'ADMIN' ? [recruiterNav, adminNav] : user?.role === 'RECRUITER' ? [recruiterNav] : [candidateNav];

  // Kéo cửa sổ rộng ra (≥ lg) khi ngăn kéo mobile đang mở: đóng nó, nếu không <dialog> bị ẩn nhưng vẫn chặn trang
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Lỗi mạng khi logout thì vẫn xóa phiên ở trình duyệt
    }
    logout();
    toast.info(TOAST_MESSAGES.LOGOUT_SUCCESS);
    navigate('/login');
  };

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      writeCollapsed(!v);
      return !v;
    });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas">
      {/* Sidebar desktop */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-line transition-[width] duration-200 lg:block',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <Sidebar sections={sections} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      {/* Sidebar mobile */}
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title={t.ui.mainNavigation} side="left" size="sm" className="lg:hidden">
        <Sidebar sections={sections} onNavigate={() => setMobileOpen(false)} className="-mx-5 -my-4 h-auto min-h-full px-3 py-2" />
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} onLogout={handleLogout} />
        <main id="main-content" className="min-h-0 flex-1 overflow-y-auto">
          <div key={location.pathname} className="mx-auto w-full max-w-[1600px] px-4 py-6 animate-fade-in-soft sm:px-6 lg:px-8 lg:py-8">
            {/* Suspense riêng để sidebar/topbar không biến mất khi page đang tải (P6) */}
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
