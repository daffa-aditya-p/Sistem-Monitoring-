import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  TableCellsIcon,
  PencilIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  FolderIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { projectsApi } from '../../services/api';
import { cn, formatDate, getStatusColor, getStatusLabel, getLanguageColor, debounce } from '../../utils/helpers';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { ConfirmModal } from '../../components/common/Modal';
import ProjectForm from './ProjectForm';

const LANGUAGES = ['PHP', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Rust', 'C++', 'C#', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Other'];
const STATUSES = ['planning', 'in_progress', 'completed', 'on_hold', 'cancelled'];

export default function Projects() {
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState('grid'); // grid or table
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [selectedLanguages, setSelectedLanguages] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);

  // Fetch projects
  const { data, isLoading } = useQuery({
    queryKey: ['projects', searchQuery, selectedStatuses, selectedLanguages],
    queryFn: async () => {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (selectedStatuses.length) params.status = selectedStatuses.join(',');
      if (selectedLanguages.length) params.language = selectedLanguages.join(',');
      
      const response = await projectsApi.getAll(params);
      return response.data.data;
    },
  });

  const projects = data?.projects || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      setDeleteModalOpen(false);
      setProjectToDelete(null);
      toast.success('Project deleted!');
    },
    onError: () => {
      toast.error('Failed to delete project');
    },
  });

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((value) => setSearchQuery(value), 300),
    []
  );

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  const handleDelete = (project) => {
    setProjectToDelete(project.id);
    setDeleteModalOpen(true);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingProject(null);
  };

  const toggleStatus = (status) => {
    setSelectedStatuses(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const toggleLanguage = (lang) => {
    setSelectedLanguages(prev =>
      prev.includes(lang)
        ? prev.filter(l => l !== lang)
        : [...prev, lang]
    );
  };

  const clearFilters = () => {
    setSelectedStatuses([]);
    setSelectedLanguages([]);
    setSearchQuery('');
  };

  const hasFilters = selectedStatuses.length > 0 || selectedLanguages.length > 0 || searchQuery;

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Projects
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your development projects
          </p>
        </div>

        <Button
          leftIcon={<PlusIcon className="w-4 h-4" />}
          onClick={() => setFormOpen(true)}
        >
          New Project
        </Button>
      </div>

      {/* Toolbar */}
      <div className="card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search projects..."
              leftIcon={<MagnifyingGlassIcon className="w-4 h-4" />}
              onChange={(e) => debouncedSearch(e.target.value)}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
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
                  {selectedStatuses.length + selectedLanguages.length}
                </span>
              )}
            </Button>

            {/* View Toggle */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                )}
              >
                <Squares2X2Icon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                )}
              >
                <TableCellsIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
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
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Status</p>
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map(status => (
                      <button
                        key={status}
                        onClick={() => toggleStatus(status)}
                        className={cn(
                          'px-3 py-1.5 text-sm rounded-lg transition-colors',
                          selectedStatuses.includes(status)
                            ? getStatusColor(status)
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                        )}
                      >
                        {getStatusLabel(status)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language Filter */}
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Language</p>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.slice(0, 8).map(lang => (
                      <button
                        key={lang}
                        onClick={() => toggleLanguage(lang)}
                        className={cn(
                          'px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1.5',
                          selectedLanguages.includes(lang)
                            ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                        )}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: getLanguageColor(lang) }}
                        />
                        {lang}
                      </button>
                    ))}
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

      {/* Content */}
      {isLoading ? (
        <div className={cn(
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            : 'space-y-2'
        )}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="card p-6">
              <div className="skeleton h-5 w-3/4 mb-3" />
              <div className="skeleton h-4 w-full mb-2" />
              <div className="skeleton h-4 w-2/3 mb-4" />
              <div className="skeleton h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderIcon className="w-8 h-8" />}
          title="No projects found"
          description={hasFilters ? "Try adjusting your filters" : "Create your first project to get started"}
          action={
            !hasFilters && (
              <Button
                leftIcon={<PlusIcon className="w-4 h-4" />}
                onClick={() => setFormOpen(true)}
              >
                Create Project
              </Button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {projects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <ProjectsTable
          projects={projects}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Project Form Modal */}
      <ProjectForm
        isOpen={formOpen}
        onClose={handleFormClose}
        project={editingProject}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={() => deleteMutation.mutate(projectToDelete)}
        title="Delete Project"
        message="Are you sure you want to delete this project? This action cannot be undone."
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

// Project Card Component
function ProjectCard({ project, index, onEdit, onDelete }) {
  const statusColor = {
    planning: 'border-slate-300 dark:border-slate-600',
    in_progress: 'border-blue-400',
    completed: 'border-emerald-400',
    on_hold: 'border-amber-400',
    cancelled: 'border-red-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className={cn(
        'card group cursor-pointer overflow-hidden',
        'border-t-4',
        statusColor[project.status]
      )}
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-white truncate">
              {project.name}
            </h3>
            {project.programming_language && (
              <div className="flex items-center gap-1.5 mt-1">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: getLanguageColor(project.programming_language) }}
                />
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {project.programming_language}
                </span>
              </div>
            )}
          </div>
          <Badge status={project.status} size="sm" />
        </div>

        {/* Description */}
        {project.description && (
          <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
            {project.description}
          </p>
        )}

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-slate-500 dark:text-slate-400">Progress</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {project.completion_percentage}%
            </span>
          </div>
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${project.completion_percentage}%` }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full"
            />
          </div>
        </div>

        {/* Dates */}
        {(project.start_date || project.end_date) && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
            {project.start_date && (
              <span>{formatDate(project.start_date)}</span>
            )}
            {project.start_date && project.end_date && <span>→</span>}
            {project.end_date && (
              <span>{formatDate(project.end_date)}</span>
            )}
          </div>
        )}

        {/* Links & Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            {project.repository_url && (
              <a
                href={project.repository_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 
                           hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <ArrowTopRightOnSquareIcon className="w-4 h-4" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 
                         hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
            >
              <PencilIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 
                         hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Projects Table Component
function ProjectsTable({ projects, onEdit, onDelete }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Project
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Language
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Progress
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Dates
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            {projects.map((project) => (
              <tr 
                key={project.id} 
                className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900 dark:text-white">
                    {project.name}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {project.programming_language && (
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: getLanguageColor(project.programming_language) }}
                      />
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {project.programming_language}
                      </span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge status={project.status} size="sm" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 min-w-[120px]">
                    <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all"
                        style={{ width: `${project.completion_percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-slate-600 dark:text-slate-400 w-10">
                      {project.completion_percentage}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {project.start_date ? formatDate(project.start_date) : '-'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onEdit(project)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 
                                 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(project)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 
                                 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
