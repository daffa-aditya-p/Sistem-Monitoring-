import { motion } from 'framer-motion';
import { cn } from '../../utils/helpers';

export default function LoadingSpinner({ size = 'md', className }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
    xl: 'w-16 h-16 border-4',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn('flex items-center justify-center', className)}
    >
      <div
        className={cn(
          'rounded-full border-primary-200 border-t-primary-600 animate-spin',
          sizes[size]
        )}
      />
    </motion.div>
  );
}
