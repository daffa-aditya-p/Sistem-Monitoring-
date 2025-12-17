import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  CurrencyDollarIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  FolderIcon,
} from '@heroicons/react/24/outline';
import { clientsApi, projectsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, calculatePercentageChange } from '../../utils/helpers';
import StatsCard from '../../components/charts/StatsCard';
import IncomeChart from '../../components/charts/IncomeChart';
import ProjectsChart from '../../components/charts/ProjectsChart';
import LanguageChart from '../../components/charts/LanguageChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function Dashboard() {
  const { user } = useAuth();

  // Fetch client stats
  const { data: clientStats, isLoading: clientsLoading } = useQuery({
    queryKey: ['clientStats'],
    queryFn: async () => {
      const response = await clientsApi.getStats();
      return response.data.data;
    },
  });

  // Fetch project stats
  const { data: projectStats, isLoading: projectsLoading } = useQuery({
    queryKey: ['projectStats'],
    queryFn: async () => {
      const response = await projectsApi.getStats();
      return response.data.data;
    },
  });

  const isLoading = clientsLoading || projectsLoading;

  // Calculate percentage changes
  const incomeChange = clientStats 
    ? calculatePercentageChange(clientStats.thisMonthIncome, clientStats.lastMonthIncome)
    : 0;

  const statsCards = [
    {
      title: 'Total Income',
      value: formatCurrency(clientStats?.totalIncome || 0),
      icon: CurrencyDollarIcon,
      color: 'emerald',
      trend: incomeChange,
      trendLabel: 'vs last month',
    },
    {
      title: 'Pending Payment',
      value: formatCurrency(clientStats?.pendingIncome || 0),
      icon: ClockIcon,
      color: 'amber',
      subtitle: `${clientStats?.byPaymentStatus?.find(s => s.status === 'pending')?.count || 0} invoices`,
    },
    {
      title: 'Outstanding',
      value: formatCurrency(clientStats?.outstandingIncome || 0),
      icon: ExclamationTriangleIcon,
      color: 'red',
      subtitle: `${clientStats?.overdueCount || 0} overdue`,
    },
    {
      title: 'Total Projects',
      value: projectStats?.total || 0,
      icon: FolderIcon,
      color: 'blue',
      subtitle: `${projectStats?.byStatus?.find(s => s.status === 'in_progress')?.count || 0} active`,
    },
  ];

  return (
    <div className="space-y-6 relative">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-slate-900 dark:text-white"
          >
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-slate-500 dark:text-slate-400 mt-1"
          >
            Here's what's happening with your projects today.
          </motion.p>
        </div>

        {user?.role === 'demo' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 
                       dark:border-amber-800 rounded-xl text-sm text-amber-700 dark:text-amber-300"
          >
            👀 Demo mode - View only access
          </motion.div>
        )}
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-6">
              <div className="skeleton h-4 w-24 mb-3" />
              <div className="skeleton h-8 w-32 mb-2" />
              <div className="skeleton h-3 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <StatsCard {...stat} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <IncomeChart data={clientStats?.byPaymentStatus} isLoading={clientsLoading} />
        </motion.div>

        {/* Projects Over Time */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <ProjectsChart data={projectStats?.monthlyCreated} isLoading={projectsLoading} />
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <LanguageChart data={projectStats?.byLanguage} isLoading={projectsLoading} />
      </motion.div>
    </div>
  );
}
