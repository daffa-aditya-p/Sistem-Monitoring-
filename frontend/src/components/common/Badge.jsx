import { cn, getStatusColor, getStatusLabel } from '../../utils/helpers';

export default function Badge({ 
  children, 
  variant = 'default',
  status,
  size = 'md',
  dot = false,
  icon,
  className 
}) {
  const variants = {
    default: 'badge-slate',
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };

  // If status prop is provided, use status-based styling
  if (status) {
    return (
      <span
        className={cn(
          'badge inline-flex items-center gap-1.5',
          getStatusColor(status),
          sizes[size],
          className
        )}
      >
        {dot && (
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
        )}
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {children || getStatusLabel(status)}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'badge',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
      )}
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </span>
  );
}
