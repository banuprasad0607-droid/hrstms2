import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface QuickActionTileProps {
  icon: ReactNode;
  title: string;
  description?: string;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'success' | 'warning';
  className?: string;
}

export function QuickActionTile({
  icon,
  title,
  description,
  href,
  onClick,
  variant = 'default',
  className,
}: QuickActionTileProps) {
  const variantStyles = {
    default: 'bg-card border-border/40 hover:border-border',
    primary: 'bg-primary/5 border-primary/20 hover:border-primary/40',
    success: 'bg-success/5 border-success/20 hover:border-success/40',
    warning: 'bg-warning/5 border-warning/20 hover:border-warning/40',
  };

  const iconBg = {
    default: 'bg-muted',
    primary: 'bg-primary/10',
    success: 'bg-success/10',
    warning: 'bg-warning/10',
  };

  const content = (
    <div 
      className={cn(
        'flex flex-col items-center text-center p-4 sm:p-5 rounded-xl border transition-all duration-200',
        'hover:shadow-lg cursor-pointer active:scale-[0.98]',
        variantStyles[variant],
        className
      )}
    >
      <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center mb-3', iconBg[variant])}>
        {icon}
      </div>
      <h3 className="font-semibold text-sm text-foreground">{title}</h3>
      {description && (
        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{description}</p>
      )}
    </div>
  );

  if (href) {
    return <Link to={href}>{content}</Link>;
  }

  return <div onClick={onClick}>{content}</div>;
}
