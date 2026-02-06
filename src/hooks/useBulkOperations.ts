import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { getToken } from '../utils/auth';

export const useBulkOperations = () => {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const toggleSelection = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const toggleAll = (allIds: number[]) => {
    if (selectedIds.length === allIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allIds);
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const bulkDelete = async (onSuccess?: () => void) => {
    if (selectedIds.length === 0) {
      toast.error('No properties selected');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedIds.length} properties? This action cannot be undone.`
    );

    if (!confirmed) return;

    setIsLoading(true);

    try {
      const token = getToken();
      const response = await axios.post(
        '/api/admin/properties/bulk-delete',
        selectedIds,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        toast.success(response.data.message || `✅ Deleted ${response.data.deleted_count} properties`);
        setSelectedIds([]);
        onSuccess?.();
      }
    } catch (error: any) {
      console.error('Bulk delete error:', error);
      toast.error(error.response?.data?.detail || 'Failed to delete properties');
    } finally {
      setIsLoading(false);
    }
  };

  const bulkEdit = async (updates: {
    status?: string;
    price_adjustment?: number;
    developer_id?: number;
  }, onSuccess?: () => void) => {
    if (selectedIds.length === 0) {
      toast.error('No properties selected');
      return;
    }

    setIsLoading(true);

    try {
      const token = getToken();
      const response = await axios.post(
        '/api/admin/properties/bulk-edit',
        {
          property_ids: selectedIds,
          updates
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        toast.success(response.data.message || `✅ Updated ${response.data.updated_count} properties`);
        setSelectedIds([]);
        onSuccess?.();
      }
    } catch (error: any) {
      console.error('Bulk edit error:', error);
      toast.error(error.response?.data?.detail || 'Failed to update properties');
    } finally {
      setIsLoading(false);
    }
  };

  return {
    selectedIds,
    isLoading,
    toggleSelection,
    toggleAll,
    clearSelection,
    bulkDelete,
    bulkEdit
  };
};


