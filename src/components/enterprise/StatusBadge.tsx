import { cn } from '@/lib/utils';

type StatusType = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'active' | 'inactive' | 'draft' | 'good' | 'low' | 'critical';

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
  size?: 'sm' | 'md';
}

const statusConfig: Record<string, { bg: string; text: string; label?: string }> = {
  pending: { bg: 'bg-warning/10', text: 'text-warning' },
  approved: { bg: 'bg-success/10', text: 'text-success' },
  rejected: { bg: 'bg-destructive/10', text: 'text-destructive' },
  cancelled: { bg: 'bg-muted', text: 'text-muted-foreground' },
  active: { bg: 'bg-success/10', text: 'text-success' },
  inactive: { bg: 'bg-muted', text: 'text-muted-foreground' },
  draft: { bg: 'bg-muted', text: 'text-muted-foreground' },
  good: { bg: 'bg-success/10', text: 'text-success', label: 'Good' },
  low: { bg: 'bg-warning/10', text: 'text-warning', label: 'Low' },
  critical: { bg: 'bg-destructive/10', text: 'text-destructive', label: 'Critical' },
};

export function StatusBadge({ status, className, size = 'sm' }: StatusBadgeProps) {
  const config = statusConfig[status.toLowerCase()] || { bg: 'bg-muted', text: 'text-muted-foreground' };
  const displayLabel = config.label || status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium capitalize',
        config.bg,
        config.text,
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        className
      )}
    >
      {displayLabel}
    </span>
  );
}
