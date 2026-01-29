import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  icon?: ReactNode;
  iconBg?: string;
  trend?: { value: number; positive: boolean };
  subtitle?: string;
  className?: string;
}

export function StatCard({ 
  title, 
  value, 
  icon, 
  iconBg = 'bg-primary/10',
  trend, 
  subtitle,
  className 
}: StatCardProps) {
  return (
    <div
      className={cn(
        'bg-card rounded-xl border border-border/60 p-4 shadow-card hover:shadow-card-hover transition-shadow',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {title}
          </p>
          <p className="text-2xl font-semibold text-foreground tracking-tight">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && (
            <div className={cn(
              'flex items-center gap-1 text-xs font-medium',
              trend.positive ? 'text-success' : 'text-destructive'
            )}>
              {trend.positive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>{trend.positive ? '+' : ''}{trend.value}%</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconBg)}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
