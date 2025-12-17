import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectsApi } from '../../services/api';
import { Modal } from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';

const LANGUAGES = [
  { value: 'PHP', label: 'PHP' },
  { value: 'JavaScript', label: 'JavaScript' },
  { value: 'TypeScript', label: 'TypeScript' },
  { value: 'Python', label: 'Python' },
  { value: 'Java', label: 'Java' },
  { value: 'Go', label: 'Go' },
  { value: 'Rust', label: 'Rust' },
  { value: 'C++', label: 'C++' },
  { value: 'C#', label: 'C#' },
  { value: 'Ruby', label: 'Ruby' },
  { value: 'Swift', label: 'Swift' },
  { value: 'Kotlin', label: 'Kotlin' },
  { value: 'Dart', label: 'Dart' },
  { value: 'Other', label: 'Other' },
];

const STATUSES = [
  { value: 'planning', label: 'Planning' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export default function ProjectForm({ isOpen, onClose, project }) {
  const queryClient = useQueryClient();
  const isEditing = !!project;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    programming_language: '',
    repository_url: '',
    demo_url: '',
    status: 'planning',
    priority: 'medium',
    start_date: '',
    end_date: '',
    completion_percentage: 0,
  });
  const [errors, setErrors] = useState({});

  // Reset form when modal opens/closes or project changes
  useEffect(() => {
    if (isOpen) {
      if (project) {
        setFormData({
          name: project.name || '',
          description: project.description || '',
          programming_language: project.programming_language || '',
          repository_url: project.repository_url || '',
          demo_url: project.demo_url || '',
          status: project.status || 'planning',
          priority: project.priority || 'medium',
          start_date: project.start_date || '',
          end_date: project.end_date || '',
          completion_percentage: project.completion_percentage || 0,
        });
      } else {
        setFormData({
          name: '',
          description: '',
          programming_language: '',
          repository_url: '',
          demo_url: '',
          status: 'planning',
          priority: 'medium',
          start_date: '',
          end_date: '',
          completion_percentage: 0,
        });
      }
      setErrors({});
    }
  }, [isOpen, project]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data) => projectsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      toast.success('Project created!');
      onClose();
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to create project';
      toast.error(message);
      if (error.response?.data?.details) {
        const fieldErrors = {};
        error.response.data.details.forEach(d => {
          fieldErrors[d.field] = d.message;
        });
        setErrors(fieldErrors);
      }
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data) => projectsApi.update(project.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      toast.success('Project updated!');
      onClose();
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to update project';
      toast.error(message);
    },
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Project name is required';
    if (formData.name.length > 150) newErrors.name = 'Name must be 150 characters or less';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Clean up data
    const data = {
      ...formData,
      repository_url: formData.repository_url || null,
      demo_url: formData.demo_url || null,
      start_date: formData.start_date || null,
      end_date: formData.end_date || null,
      programming_language: formData.programming_language || null,
    };

    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Basic Information
          </h3>

          <Input
            label="Project Name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="Enter project name"
            error={errors.name}
            required
          />

          <Textarea
            label="Description"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Describe your project..."
            rows={3}
          />
        </div>

        {/* Technical Details */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Technical Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Programming Language"
              value={formData.programming_language}
              onChange={(e) => handleChange('programming_language', e.target.value)}
              options={LANGUAGES}
              placeholder="Select language"
            />

            <Select
              label="Status"
              value={formData.status}
              onChange={(e) => handleChange('status', e.target.value)}
              options={STATUSES}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Repository URL"
              type="url"
              value={formData.repository_url}
              onChange={(e) => handleChange('repository_url', e.target.value)}
              placeholder="https://github.com/..."
            />

            <Input
              label="Demo URL"
              type="url"
              value={formData.demo_url}
              onChange={(e) => handleChange('demo_url', e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        {/* Timeline & Progress */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Timeline & Progress
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={formData.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
            />

            <Input
              label="End Date"
              type="date"
              value={formData.end_date}
              onChange={(e) => handleChange('end_date', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => handleChange('priority', e.target.value)}
              options={PRIORITIES}
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Progress ({formData.completion_percentage}%)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={formData.completion_percentage}
                onChange={(e) => handleChange('completion_percentage', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none 
                           cursor-pointer accent-primary-600"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {isEditing ? 'Update Project' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
