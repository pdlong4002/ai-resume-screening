import React from 'react';
import { cn } from './cn';

/** Thẻ nền trắng, viền 1px, bo 12px (U2b). Không bóng mờ, không hiệu ứng kính. */
export function Card({ className, ...rest }: React.ComponentProps<'div'>) {
  return <div className={cn('rounded-card border border-line bg-surface shadow-card', className)} {...rest} />;
}

export type CardHeaderProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Thẻ tiêu đề thật (mặc định h2) để giữ thứ tự heading của trang. */
  as?: 'h2' | 'h3';
};

export function CardHeader({ title, description, actions, as: Heading = 'h2', className, ...rest }: CardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4', className)} {...rest}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <Heading className="text-base font-bold text-ink">{title}</Heading>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, ...rest }: React.ComponentProps<'div'>) {
  return <div className={cn('px-5 py-4', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-end gap-2 rounded-b-card border-t border-line bg-surface-muted px-5 py-3', className)}
      {...rest}
    />
  );
}

export default Card;
