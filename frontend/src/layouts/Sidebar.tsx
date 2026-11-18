import { NavLink } from 'react-router-dom';
import { CheckSquare, ChevronsLeft, ChevronsRight, HelpCircle, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLanguageStore } from '../store';
import { cn, IconButton } from '../ui';
import type { NavSection } from './navigation';

export type SidebarProps = {
  section: NavSection;
  /** Thu gọn chỉ còn icon (desktop). */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Gọi sau khi bấm một mục (đóng menu mobile). */
  onNavigate?: () => void;
  className?: string;
};

function Item({
  to,
  label,
  icon: Icon,
  collapsed,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'flex min-h-10 items-center gap-3 rounded-control px-3 text-sm transition-colors',
          collapsed && 'justify-center px-0',
          isActive ? 'bg-brand-200 font-bold text-brand-900' : 'font-semibold text-ink-soft hover:bg-brand-100 hover:text-brand-900',
        )
      }
    >
      <Icon className="size-4.5 shrink-0" aria-hidden="true" />
      <span className={cn(collapsed && 'sr-only')}>{label}</span>
    </NavLink>
  );
}

/** Thanh bên dùng chung cho mọi vai trò (U3): trắng, viền phải, mục đang chọn nền matcha. */
export function Sidebar({ section, collapsed = false, onToggleCollapsed, onNavigate, className }: SidebarProps) {
  const { t } = useLanguageStore();

  return (
    <div className={cn('flex h-full flex-col justify-between gap-6 bg-surface px-3 py-5', className)}>
      <div className="flex flex-col gap-6">
        <div className={cn('flex items-center gap-2.5 px-2', collapsed && 'justify-center px-0')}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-brand-700 text-white">
            <CheckSquare className="size-4.5" aria-hidden="true" />
          </span>
          <span className={cn('text-lg font-extrabold tracking-tight text-ink', collapsed && 'sr-only')}>screenly</span>
        </div>

        <nav aria-label={t.ui.mainNavigation} className="flex flex-col gap-0.5">
          {!collapsed && <span className="px-3 pb-1.5 text-xs font-semibold text-muted">{section.title(t)}</span>}
          {section.items.map((item) => (
            <Item
              key={item.to}
              to={item.to}
              label={item.label(t)}
              icon={item.icon}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-0.5">
        <Item to="/settings" label={t.nav.settings} icon={Settings} collapsed={collapsed} onNavigate={onNavigate} />
        <a
          href="mailto:support@screenly.ai"
          title={collapsed ? t.ui.help : undefined}
          className={cn(
            'flex min-h-10 items-center gap-3 rounded-control px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-100 hover:text-brand-900',
            collapsed && 'justify-center px-0',
          )}
        >
          <HelpCircle className="size-4.5 shrink-0" aria-hidden="true" />
          <span className={cn(collapsed && 'sr-only')}>{t.ui.help}</span>
        </a>
        {onToggleCollapsed && (
          <IconButton
            label={collapsed ? t.ui.expandSidebar : t.ui.collapseSidebar}
            icon={collapsed ? <ChevronsRight className="size-4.5" aria-hidden="true" /> : <ChevronsLeft className="size-4.5" aria-hidden="true" />}
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            className={cn('mt-2', collapsed ? 'self-center' : 'self-end')}
          />
        )}
      </div>
    </div>
  );
}

export default Sidebar;
