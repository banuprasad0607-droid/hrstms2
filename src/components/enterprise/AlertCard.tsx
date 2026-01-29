import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react';

interface AlertCardProps {
  variant: 'info' | 'warning' | 'success' | 'error';
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function AlertCard({
  variant,
  title,
  description,
  action,
  className,
}: AlertCardProps) {
  const variants = {
    info: {
      bg: 'bg-info/5 border-info/20',
      icon: <Info className="h-5 w-5 text-info" />,
      iconBg: 'bg-info/10',
    },
    warning: {
      bg: 'bg-warning/5 border-warning/20',
      icon: <AlertTriangle className="h-5 w-5 text-warning" />,
      iconBg: 'bg-warning/10',
    },
    success: {
      bg: 'bg-success/5 border-success/20',
      icon: <CheckCircle className="h-5 w-5 text-success" />,
      iconBg: 'bg-success/10',
    },
    error: {
      bg: 'bg-destructive/5 border-destructive/20',
      icon: <XCircle className="h-5 w-5 text-destructive" />,
      iconBg: 'bg-destructive/10',
    },
  };

  const config = variants[variant];

  return (
    <div 
      className={cn(
        'flex items-start gap-4 p-4 rounded-xl border',
        config.bg,
        className
      )}
    >
      <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', config.iconBg)}>
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm text-foreground">{title}</h4>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        )}
      </div>
      {action && (
        <div className="shrink-0">{action}</div>
      )}
    </div>
  );
}
