import React from 'react';
import { cn } from './cn';

export type PageHeaderProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Nút hành động bên phải (Tải CV lên, Xuất CSV…); tự xuống dòng trên màn hình hẹp. */
  actions?: React.ReactNode;
  /** Badge cạnh tiêu đề, ví dụ trạng thái phiên lọc hồ sơ. */
  badge?: React.ReactNode;
  /** Đường dẫn phía trên tiêu đề (breadcrumb). */
  breadcrumb?: React.ReactNode;
  className?: string;
};

/** Đầu trang thống nhất (U2b): một h1 duy nhất cho mỗi trang. */
export function PageHeader({ title, description, actions, badge, breadcrumb, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {breadcrumb && <div className="text-sm text-muted">{breadcrumb}</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-title font-extrabold text-ink">{title}</h1>
            {badge}
          </div>
          {description && <p className="max-w-3xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </div>
  );
}

export default PageHeader;
