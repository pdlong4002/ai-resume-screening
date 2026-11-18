import React from 'react';
import { cn } from './cn';

/** Khối giữ chỗ khi đang tải (U2b). Không nhấp nháy nếu người dùng bật giảm chuyển động. */
export function Skeleton({ className, ...rest }: React.ComponentProps<'div'>) {
  return <div aria-hidden="true" className={cn('rounded-control bg-brand-100 motion-safe:animate-pulse', className)} {...rest} />;
}

export default Skeleton;
