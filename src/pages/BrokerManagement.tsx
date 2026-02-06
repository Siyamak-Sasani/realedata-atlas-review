import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { UserPlus, Mail, Phone, Building2, Shield, Check, X, Ban, CheckCircle, Edit, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

interface Broker {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  agency_name: string;
  rera_license: string;
  account_status: string;
  trial_start_date: string;
  trial_end_date: string;
  subscription_start_date?: string;
  payment_waived: number;
  stripe_customer_id?: string;
  created_at: string;
  last_login?: string;
}

export default function BrokerManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [brokerToDelete, setBrokerToDelete] = useState<number | null>(null);
  const [brokerToEdit, setBrokerToEdit] = useState<Broker | null>(null);
  const [brokerForPermissions, setBrokerForPermissions] = useState<Broker | null>(null);

  const [addForm, setAddForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    agency_name: '',
    rera_license: '',
    password: '',
    grant_free_service: false
  });

  const [editForm, setEditForm] = useState({
    full_name: '',
    phone: '',
    agency_name: '',
    rera_license: '',
  });

  const queryClient = useQueryClient();

  const { data: brokersData, isLoading } = useQuery({
    queryKey: ['brokers'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/admin/brokers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch brokers');
      return response.json();
    },
    staleTime: 0,
  });

  const addMutation = useMutation({
    mutationFn: async (data: typeof addForm) => {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/admin/brokers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create broker');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      setShowAddModal(false);
      setAddForm({
        full_name: '',
        email: '',
        phone: '',
        agency_name: '',
        rera_license: '',
        password: '',
        grant_free_service: false
      });
      toast.success('Broker added successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to add broker: ${error.message}`);
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof editForm }) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to update broker');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      setShowEditModal(false);
      setBrokerToEdit(null);
      toast.success('Broker updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update broker: ${error.message}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error('Failed to delete broker');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      setShowDeleteConfirm(false);
      setBrokerToDelete(null);
      toast.success('Broker deleted successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete broker: ${error.message}`);
    }
  });

  const grantFreeMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}/grant-free`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to grant free service');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      toast.success('Free service granted successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to grant free service: ${error.message}`);
    }
  });

  const revokeFreeMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}/revoke-free`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to revoke free service');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      toast.success('Free service revoked successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to revoke free service: ${error.message}`);
    }
  });

  const activateMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}/activate`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to activate broker');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      toast.success('Broker activated successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to activate broker: ${error.message}`);
    }
  });

  const suspendMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}/suspend`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to suspend broker');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brokers'] });
      toast.success('Broker suspended successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to suspend broker: ${error.message}`);
    }
  });

  // Permissions management
  const { data: permissionsData, refetch: refetchPermissions } = useQuery({
    queryKey: ['broker-permissions', brokerForPermissions?.id],
    queryFn: async () => {
      if (!brokerForPermissions) return null;
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${brokerForPermissions.id}/permissions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch permissions');
      return response.json();
    },
    enabled: !!brokerForPermissions,
  });

  const updatePermissionsMutation = useMutation({
    mutationFn: async ({ id, permissions }: { id: number; permissions: any }) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/brokers/${id}/permissions`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(permissions)
      });

      if (!response.ok) throw new Error('Failed to update permissions');
      return response.json();
    },
    onSuccess: () => {
      refetchPermissions();
      toast.success('Permissions updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update permissions: ${error.message}`);
    }
  });

  const brokers = brokersData?.brokers || [];
  const filteredBrokers = brokers.filter((broker: Broker) => {
    const matchesSearch = searchTerm === '' || 
      broker.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      broker.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      broker.agency_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === '' || broker.account_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const styles = {
      trial: 'bg-blue-100 text-blue-800',
      active: 'bg-green-100 text-green-800',
      payment_required: 'bg-yellow-100 text-yellow-800',
      suspended: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Broker Management</h1>
          <p className="text-gray-600 mt-1">Manage broker accounts and subscriptions</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Add Broker
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Search by name, email, or agency..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
          >
            <option value="">All Statuses</option>
            <option value="trial">Trial</option>
            <option value="active">Active</option>
            <option value="payment_required">Payment Required</option>
            <option value="suspended">Suspended</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">Loading brokers...</div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Broker</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trial Ends</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredBrokers.map((broker: Broker) => (
                <tr key={broker.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <div className="font-medium text-gray-900">{broker.full_name}</div>
                      <div className="text-sm text-gray-500">{broker.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700">{broker.agency_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-700">{broker.phone}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <Shield className="w-3 h-3" />
                      {broker.rera_license}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(broker.account_status)}`}>
                        {broker.account_status}
                      </span>
                      {broker.payment_waived === 1 && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Free
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {broker.trial_end_date}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {broker.payment_waived === 0 ? (
                        <button
                          onClick={() => grantFreeMutation.mutate(broker.id)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Grant Free Service"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => revokeFreeMutation.mutate(broker.id)}
                          className="p-1 text-orange-600 hover:bg-orange-50 rounded transition-colors"
                          title="Revoke Free Service"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                      
                      {broker.account_status === 'suspended' ? (
                        <button
                          onClick={() => activateMutation.mutate(broker.id)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Activate"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => suspendMutation.mutate(broker.id)}
                          className="p-1 text-yellow-600 hover:bg-yellow-50 rounded transition-colors"
                          title="Suspend"
                        >
                          <Ban className="w-5 h-5" />
                        </button>
                      )}
                      
                      <button
                        onClick={() => {
                          setBrokerToEdit(broker);
                          setEditForm({
                            full_name: broker.full_name,
                            phone: broker.phone,
                            agency_name: broker.agency_name,
                            rera_license: broker.rera_license,
                          });
                          setShowEditModal(true);
                        }}
                        className="p-1 text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={() => {
                          setBrokerForPermissions(broker);
                          setShowPermissionsModal(true);
                        }}
                        className="p-1 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                        title="Manage Permissions"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={() => {
                          setBrokerToDelete(broker.id);
                          setShowDeleteConfirm(true);
                        }}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredBrokers.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No brokers found
            </div>
          )}
        </div>
      )}

      {/* Add Broker Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Add New Broker</h2>
            <form onSubmit={(e) => { e.preventDefault(); addMutation.mutate(addForm); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={addForm.full_name}
                  onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  placeholder="+971-XX-XXX-XXXX"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agency Name</label>
                <input
                  type="text"
                  value={addForm.agency_name}
                  onChange={(e) => setAddForm({ ...addForm, agency_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RERA License</label>
                <input
                  type="text"
                  value={addForm.rera_license}
                  onChange={(e) => setAddForm({ ...addForm, rera_license: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  placeholder="e.g., 123456789"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="freeService"
                  checked={addForm.grant_free_service}
                  onChange={(e) => setAddForm({ ...addForm, grant_free_service: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-600"
                />
                <label htmlFor="freeService" className="text-sm font-medium text-gray-700">
                  Grant free service (no payment required)
                </label>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {addMutation.isPending ? 'Adding...' : 'Add Broker'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permissions Modal */}
      {showPermissionsModal && brokerForPermissions && permissionsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-2xl font-bold mb-4">Manage Permissions</h2>
            <p className="text-gray-600 mb-6">
              Configure feature access for <strong>{brokerForPermissions.full_name}</strong>
            </p>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">View Developers</div>
                  <div className="text-sm text-gray-500">Can view developer directory</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_view_developers === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_view_developers: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">Edit Developers</div>
                  <div className="text-sm text-gray-500">Can create/edit/delete developers</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_edit_developers === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_edit_developers: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">View Analytics</div>
                  <div className="text-sm text-gray-500">Can access analytics dashboard</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_view_analytics === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_view_analytics: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">Manage Properties</div>
                  <div className="text-sm text-gray-500">Can add/edit properties</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_manage_properties === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_manage_properties: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">View Outreach</div>
                  <div className="text-sm text-gray-500">Can access outreach & CRM tools</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_view_outreach === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_view_outreach: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">Access Chat (Atlas AI)</div>
                  <div className="text-sm text-gray-500">Can use AI assistant</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_access_chat === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_access_chat: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">View Business Overview</div>
                  <div className="text-sm text-gray-500">Can access business metrics</div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionsData.can_view_business_overview === 1}
                  onChange={(e) => updatePermissionsMutation.mutate({
                    id: brokerForPermissions.id,
                    permissions: { ...permissionsData, can_view_business_overview: e.target.checked }
                  })}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-600"
                />
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={() => {
                  setShowPermissionsModal(false);
                  setBrokerForPermissions(null);
                }}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Broker Modal */}
      {showEditModal && brokerToEdit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Edit Broker</h2>
            <form onSubmit={(e) => { e.preventDefault(); updateMutation.mutate({ id: brokerToEdit.id, data: editForm }); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={brokerToEdit.email}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
                />
                <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  placeholder="+971-XX-XXX-XXXX"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agency Name</label>
                <input
                  type="text"
                  value={editForm.agency_name}
                  onChange={(e) => setEditForm({ ...editForm, agency_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RERA License</label>
                <input
                  type="text"
                  value={editForm.rera_license}
                  onChange={(e) => setEditForm({ ...editForm, rera_license: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  placeholder="e.g., 123456789"
                  required
                />
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {updateMutation.isPending ? 'Updating...' : 'Update Broker'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setBrokerToEdit(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-red-600">Confirm Delete</h2>
            <p className="text-gray-700 mb-6">
              Are you sure you want to delete this broker? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => brokerToDelete && deleteMutation.mutate(brokerToDelete)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setBrokerToDelete(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
