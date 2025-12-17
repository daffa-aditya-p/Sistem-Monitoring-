import { useState, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  BanknotesIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { clientsApi } from '../../services/api';
import { cn, formatRupiah, formatDate, debounce } from '../../utils/helpers';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { ConfirmModal } from '../../components/common/Modal';
import ClientForm from './ClientForm';

const PAYMENT_STATUSES = ['pending', 'paid', 'overdue', 'cancelled'];

export default function Clients() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);

  // Fetch clients
  const { data, isLoading } = useQuery({
    queryKey: ['clients', searchQuery, selectedStatuses],
    queryFn: async () => {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (selectedStatuses.length) params.payment_status = selectedStatuses.join(',');
      
      const response = await clientsApi.getAll(params);
      return response.data.data;
    },
  });

  // Fetch stats
  const { data: statsData } = useQuery({
    queryKey: ['clients-stats'],
    queryFn: async () => {
      const response = await clientsApi.getStats();
      return response.data.data;
    },
  });

  const clients = data?.clients || [];
  const stats = statsData || {};

  // Sort clients
  const sortedClients = useMemo(() => {
    const sorted = [...clients].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      // Handle numeric sorting
      if (sortConfig.key === 'project_value') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      }

      // Handle date sorting
      if (sortConfig.key === 'created_at' || sortConfig.key === 'deadline') {
        aValue = aValue ? new Date(aValue).getTime() : 0;
        bValue = bValue ? new Date(bValue).getTime() : 0;
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [clients, sortConfig]);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => clientsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      queryClient.invalidateQueries(['clients-stats']);
      setDeleteModalOpen(false);
      setClientToDelete(null);
      toast.success('Client deleted!');
    },
    onError: () => {
      toast.error('Failed to delete client');
    },
  });

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((value) => setSearchQuery(value), 300),
    []
  );

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormOpen(true);
  };

  const handleDelete = (client) => {
    setClientToDelete(client.id);
    setDeleteModalOpen(true);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingClient(null);
  };

  const toggleStatus = (status) => {
    setSelectedStatuses(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const clearFilters = () => {
    setSelectedStatuses([]);
    setSearchQuery('');
  };

  const hasFilters = selectedStatuses.length > 0 || searchQuery;

  // Calculate totals from stats
  const totalPaid = stats.paid_amount || 0;
  const totalPending = stats.pending_amount || 0;
  const totalOverdue = stats.overdue_amount || 0;
  const totalClients = stats.total_clients || 0;

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Clients
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your clients and track payments
          </p>
        </div>

        <Button
          leftIcon={<PlusIcon className="w-4 h-4" />}
          onClick={() => setFormOpen(true)}
        >
          New Client
        </Button>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <FinancialCard
          title="Total Clients"
          value={totalClients}
          icon={<UserGroupIcon className="w-5 h-5" />}
          color="primary"
          index={0}
        />
        <FinancialCard
          title="Total Paid"
          value={formatRupiah(totalPaid)}
          icon={<CheckCircleIcon className="w-5 h-5" />}
          color="success"
          trend={totalPaid > 0 ? 'up' : undefined}
          index={1}
        />
        <FinancialCard
          title="Pending Payment"
          value={formatRupiah(totalPending)}
          icon={<ClockIcon className="w-5 h-5" />}
          color="warning"
          index={2}
        />
        <FinancialCard
          title="Overdue"
          value={formatRupiah(totalOverdue)}
          icon={<XCircleIcon className="w-5 h-5" />}
          color="danger"
          trend={totalOverdue > 0 ? 'down' : undefined}
          index={3}
        />
      </div>

      {/* Toolbar */}
      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search clients..."
              leftIcon={<MagnifyingGlassIcon className="w-4 h-4" />}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>

          {/* Filter Toggle */}
          <Button
            variant={showFilters ? 'primary' : 'secondary'}
            size="sm"
            leftIcon={<FunnelIcon className="w-4 h-4" />}
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters
            {hasFilters && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary-200 dark:bg-primary-800 rounded">
                {selectedStatuses.length}
              </span>
            )}
          </Button>
        </div>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-700 space-y-4">
                {/* Status Filter */}
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Payment Status</p>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_STATUSES.map(status => {
                      const statusStyles = {
                        pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
                        paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                        overdue: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                        cancelled: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-400',
                      };

                      return (
                        <button
                          key={status}
                          onClick={() => toggleStatus(status)}
                          className={cn(
                            'px-3 py-1.5 text-sm rounded-lg capitalize transition-colors',
                            selectedStatuses.includes(status)
                              ? statusStyles[status]
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                          )}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clear Filters */}
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    Clear all filters
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clients Table */}
      {isLoading ? (
        <div className="card overflow-hidden">
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton w-10 h-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-1/3" />
                  <div className="skeleton h-3 w-1/4" />
                </div>
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ) : sortedClients.length === 0 ? (
        <EmptyState
          icon={<UserGroupIcon className="w-8 h-8" />}
          title="No clients found"
          description={hasFilters ? "Try adjusting your filters" : "Add your first client to get started"}
          action={
            !hasFilters && (
              <Button
                leftIcon={<PlusIcon className="w-4 h-4" />}
                onClick={() => setFormOpen(true)}
              >
                Add Client
              </Button>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <SortableHeader
                    label="Client"
                    sortKey="name"
                    currentSort={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Project"
                    sortKey="project_name"
                    currentSort={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Value"
                    sortKey="project_value"
                    currentSort={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Status"
                    sortKey="payment_status"
                    currentSort={sortConfig}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Deadline"
                    sortKey="deadline"
                    currentSort={sortConfig}
                    onSort={handleSort}
                  />
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                <AnimatePresence>
                  {sortedClients.map((client, index) => (
                    <ClientRow
                      key={client.id}
                      client={client}
                      index={index}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Client Form Modal */}
      <ClientForm
        isOpen={formOpen}
        onClose={handleFormClose}
        client={editingClient}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={() => deleteMutation.mutate(clientToDelete)}
        title="Delete Client"
        message="Are you sure you want to delete this client? This action cannot be undone."
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

// Financial Card Component
function FinancialCard({ title, value, icon, color, trend, index }) {
  const colorStyles = {
    primary: 'bg-primary-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
  };

  const bgStyles = {
    primary: 'bg-primary-50 dark:bg-primary-900/20',
    success: 'bg-emerald-50 dark:bg-emerald-900/20',
    warning: 'bg-amber-50 dark:bg-amber-900/20',
    danger: 'bg-red-50 dark:bg-red-900/20',
  };

  const textStyles = {
    primary: 'text-primary-600 dark:text-primary-400',
    success: 'text-emerald-600 dark:text-emerald-400',
    warning: 'text-amber-600 dark:text-amber-400',
    danger: 'text-red-600 dark:text-red-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="card p-5"
    >
      <div className="flex items-center justify-between">
        <div className={cn('p-2.5 rounded-xl', bgStyles[color])}>
          <span className={textStyles[color]}>{icon}</span>
        </div>
        {trend && (
          <div className={cn(
            'flex items-center gap-1 text-sm',
            trend === 'up' ? 'text-emerald-600' : 'text-red-600'
          )}>
            {trend === 'up' ? (
              <ArrowTrendingUpIcon className="w-4 h-4" />
            ) : (
              <ArrowTrendingDownIcon className="w-4 h-4" />
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
          {value}
        </p>
      </div>
    </motion.div>
  );
}

// Sortable Header Component
function SortableHeader({ label, sortKey, currentSort, onSort }) {
  const isActive = currentSort.key === sortKey;

  return (
    <th
      onClick={() => onSort(sortKey)}
      className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 
                 uppercase cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 
                 transition-colors select-none"
    >
      <div className="flex items-center gap-1">
        <span>{label}</span>
        <span className={cn('transition-opacity', isActive ? 'opacity-100' : 'opacity-0')}>
          {currentSort.direction === 'asc' ? (
            <ChevronUpIcon className="w-3 h-3" />
          ) : (
            <ChevronDownIcon className="w-3 h-3" />
          )}
        </span>
      </div>
    </th>
  );
}

// Client Row Component
function ClientRow({ client, index, onEdit, onDelete }) {
  const statusStyles = {
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    overdue: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    cancelled: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-400',
  };

  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ delay: index * 0.03 }}
      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
    >
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
            style={{
              backgroundColor: `hsl(${(client.name?.charCodeAt(0) || 0) * 10}, 70%, 50%)`,
            }}
          >
            {client.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-medium text-slate-900 dark:text-white">
              {client.name}
            </p>
            {client.email && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {client.email}
              </p>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <p className="text-slate-700 dark:text-slate-300">
          {client.project_name || '-'}
        </p>
      </td>
      <td className="px-4 py-4">
        <p className="font-medium text-slate-900 dark:text-white">
          {formatRupiah(client.project_value || 0)}
        </p>
      </td>
      <td className="px-4 py-4">
        <span className={cn(
          'px-2.5 py-1 text-xs font-medium rounded-full capitalize',
          statusStyles[client.payment_status]
        )}>
          {client.payment_status}
        </span>
      </td>
      <td className="px-4 py-4">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {client.deadline ? formatDate(client.deadline) : '-'}
        </p>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(client)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 
                       hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
          >
            <PencilIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(client)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 
                       hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </td>
    </motion.tr>
  );
}
