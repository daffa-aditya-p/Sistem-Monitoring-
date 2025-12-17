import { motion } from 'framer-motion';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/solid';
import { cn } from '../../utils/helpers';

const colorClasses = {
  emerald: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'text-emerald-600 dark:text-emerald-400',
    trend: 'text-emerald-600 dark:text-emerald-400',
  },
  amber: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'text-amber-600 dark:text-amber-400',
    trend: 'text-amber-600 dark:text-amber-400',
  },
  red: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    icon: 'text-red-600 dark:text-red-400',
    trend: 'text-red-600 dark:text-red-400',
  },
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    icon: 'text-blue-600 dark:text-blue-400',
    trend: 'text-blue-600 dark:text-blue-400',
  },
};

export default function StatsCard({
  title,
  value,
  icon: Icon,
  color = 'blue',
  trend,
  trendLabel,
  subtitle,
}) {
  const colors = colorClasses[color] || colorClasses.blue;
  const isPositiveTrend = trend > 0;

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="card p-6 hover:shadow-soft-lg cursor-default"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
          
          {/* Trend or Subtitle */}
          {trend !== undefined ? (
            <div className="flex items-center gap-1 mt-2">
              <span
                className={cn(
                  'flex items-center gap-0.5 text-sm font-medium',
                  isPositiveTrend ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'
                )}
              >
                {isPositiveTrend ? (
                  <ArrowUpIcon className="w-3 h-3" />
                ) : (
                  <ArrowDownIcon className="w-3 h-3" />
                )}
                {Math.abs(trend).toFixed(1)}%
              </span>
              {trendLabel && (
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {trendLabel}
                </span>
              )}
            </div>
          ) : subtitle ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              {subtitle}
            </p>
          ) : null}
        </div>

        {/* Icon */}
        <div className={cn('p-3 rounded-xl', colors.bg)}>
          <Icon className={cn('w-6 h-6', colors.icon)} />
        </div>
      </div>
    </motion.div>
  );
}
