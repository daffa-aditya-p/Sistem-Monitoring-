import { forwardRef } from 'react';
import { cn } from '../../utils/helpers';

const Textarea = forwardRef(({
  label,
  error,
  hint,
  className,
  containerClassName,
  rows = 4,
  ...props
}, ref) => {
  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        rows={rows}
        className={cn(
          'input resize-none',
          error && 'input-error',
          className
        )}
        {...props}
      />

      {(error || hint) && (
        <p className={cn(
          'text-sm',
          error ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'
        )}>
          {error || hint}
        </p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

export default Textarea;
