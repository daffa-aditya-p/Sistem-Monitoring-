import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { clientsApi } from '../../services/api';
import { Modal } from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';

const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function ClientForm({ isOpen, onClose, client }) {
  const queryClient = useQueryClient();
  const isEditing = !!client;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    address: '',
    project_name: '',
    project_value: '',
    payment_status: 'pending',
    deadline: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  // Reset form when modal opens/closes or client changes
  useEffect(() => {
    if (isOpen) {
      if (client) {
        setFormData({
          name: client.name || '',
          email: client.email || '',
          phone: client.phone || '',
          company: client.company || '',
          address: client.address || '',
          project_name: client.project_name || '',
          project_value: client.project_value?.toString() || '',
          payment_status: client.payment_status || 'pending',
          deadline: client.deadline || '',
          notes: client.notes || '',
        });
      } else {
        setFormData({
          name: '',
          email: '',
          phone: '',
          company: '',
          address: '',
          project_name: '',
          project_value: '',
          payment_status: 'pending',
          deadline: '',
          notes: '',
        });
      }
      setErrors({});
    }
  }, [isOpen, client]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data) => clientsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      queryClient.invalidateQueries(['clients-stats']);
      toast.success('Client added!');
      onClose();
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to add client';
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
    mutationFn: (data) => clientsApi.update(client.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      queryClient.invalidateQueries(['clients-stats']);
      toast.success('Client updated!');
      onClose();
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to update client';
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
    if (!formData.name.trim()) newErrors.name = 'Client name is required';
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    if (formData.project_value && isNaN(parseFloat(formData.project_value))) {
      newErrors.project_value = 'Project value must be a number';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Clean up data
    const data = {
      ...formData,
      email: formData.email || null,
      phone: formData.phone || null,
      company: formData.company || null,
      address: formData.address || null,
      project_name: formData.project_name || null,
      project_value: formData.project_value ? parseFloat(formData.project_value) : null,
      deadline: formData.deadline || null,
      notes: formData.notes || null,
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
      title={isEditing ? 'Edit Client' : 'Add New Client'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contact Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Contact Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Client Name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Enter client name"
              error={errors.name}
              required
            />

            <Input
              label="Company"
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
              placeholder="Company name"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="email@example.com"
              error={errors.email}
            />

            <Input
              label="Phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+62 812 3456 7890"
            />
          </div>

          <Textarea
            label="Address"
            value={formData.address}
            onChange={(e) => handleChange('address', e.target.value)}
            placeholder="Enter client address"
            rows={2}
          />
        </div>

        {/* Project Details */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Project Details
          </h3>

          <Input
            label="Project Name"
            value={formData.project_name}
            onChange={(e) => handleChange('project_name', e.target.value)}
            placeholder="Project name"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Project Value (Rp)"
              type="number"
              value={formData.project_value}
              onChange={(e) => handleChange('project_value', e.target.value)}
              placeholder="0"
              error={errors.project_value}
            />

            <Select
              label="Payment Status"
              value={formData.payment_status}
              onChange={(e) => handleChange('payment_status', e.target.value)}
              options={PAYMENT_STATUSES}
            />
          </div>

          <Input
            label="Project Deadline"
            type="date"
            value={formData.deadline}
            onChange={(e) => handleChange('deadline', e.target.value)}
          />
        </div>

        {/* Notes */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">
            Additional Notes
          </h3>

          <Textarea
            value={formData.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder="Any additional notes about this client..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading}>
            {isEditing ? 'Update Client' : 'Add Client'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
