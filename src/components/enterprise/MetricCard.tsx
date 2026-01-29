import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  iconBg?: string;
  trend?: {
    value: number;
    label?: string;
  };
  subtitle?: string;
  className?: string;
}

export function MetricCard({
  title,
  value,
  icon,
  iconBg = 'bg-primary/10',
  trend,
  subtitle,
  className,
}: MetricCardProps) {
  const trendColor = trend 
    ? trend.value > 0 
      ? 'text-success' 
      : trend.value < 0 
        ? 'text-destructive' 
        : 'text-muted-foreground'
    : null;

  const TrendIcon = trend 
    ? trend.value > 0 
      ? TrendingUp 
      : trend.value < 0 
        ? TrendingDown 
        : Minus
    : null;

  return (
    <div 
      className={cn(
        'bg-card rounded-xl border border-border/40 p-4 sm:p-5 float-card',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-sm text-muted-foreground font-medium truncate">
            {title}
          </p>
          <p className="text-2xl sm:text-3xl font-display font-bold text-foreground tracking-tight">
            {value}
          </p>
          {(trend || subtitle) && (
            <div className="flex items-center gap-2 pt-1">
              {trend && TrendIcon && (
                <span className={cn('flex items-center gap-1 text-xs font-medium', trendColor)}>
                  <TrendIcon className="h-3 w-3" />
                  {Math.abs(trend.value)}%
                </span>
              )}
              {subtitle && (
                <span className="text-xs text-muted-foreground">
                  {subtitle}
                </span>
              )}
            </div>
          )}
        </div>
        {icon && (
          <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
