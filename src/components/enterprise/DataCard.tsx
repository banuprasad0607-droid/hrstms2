import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DataCardProps {
  title?: string;
  description?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function DataCard({ 
  title, 
  description, 
  headerAction, 
  children, 
  className,
  noPadding = false 
}: DataCardProps) {
  return (
    <div className={cn(
      'bg-card rounded-xl border border-border/60 shadow-card',
      className
    )}>
      {(title || headerAction) && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
          <div>
            {title && <h3 className="text-sm font-semibold text-foreground">{title}</h3>}
            {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          </div>
          {headerAction}
        </div>
      )}
      <div className={cn(!noPadding && 'p-4')}>
        {children}
      </div>
    </div>
  );
}
