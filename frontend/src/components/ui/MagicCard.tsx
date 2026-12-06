import React from 'react';
import { cn } from '@/lib/utils';

interface MagicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  gradientSize?: number;
  gradientColor?: string;
  gradientOpacity?: number;
}

export function MagicCard({
  children,
  className,
  gradientSize: _gradientSize,
  gradientColor: _gradientColor,
  gradientOpacity: _gradientOpacity,
  ...props
}: MagicCardProps) {
  return (
    <div
      className={cn(
        'group relative flex size-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-colors duration-200 hover:border-foreground/20 dark:hover:border-brand-primary/35',
        className
      )}
      {...props}
    >
      <div className="relative z-0 size-full">{children}</div>
    </div>
  );
}
