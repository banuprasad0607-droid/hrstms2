import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FloatingCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function FloatingCard({ 
  children, 
  className, 
  hover = true,
  padding = 'md' 
}: FloatingCardProps) {
  const paddingClasses = {
    none: '',
    sm: 'p-3',
    md: 'p-4 sm:p-5',
    lg: 'p-5 sm:p-6',
  };

  return (
    <div 
      className={cn(
        'bg-card rounded-xl border border-border/40',
        hover ? 'float-card' : 'subtle-card',
        paddingClasses[padding],
        className
      )}
    >
      {children}
    </div>
  );
}
