import { ReactNode, ElementType, isValidElement, createElement } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: ReactNode | ElementType;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  // Render the icon appropriately based on its type
  const renderIcon = () => {
    // If it's already a valid React element, return it
    if (isValidElement(icon)) {
      return icon;
    }
    // If it's a component (function or forwardRef object), create element from it
    if (typeof icon === 'function') {
      return createElement(icon as ElementType, { className: 'h-6 w-6' });
    }
    // Handle forwardRef components (Lucide icons) - cast through unknown
    if (typeof icon === 'object' && icon !== null && '$$typeof' in icon) {
      return createElement(icon as unknown as ElementType, { className: 'h-6 w-6' });
    }
    return null;
  };
  
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-4">
        {renderIcon()}
      </div>
      <h3 className="text-sm font-medium text-foreground mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
