import { useState, Component } from 'react';
import type { ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

// Error Boundary to catch render crashes
class OutreachErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <h2 className="text-xl font-bold text-red-800 mb-2">Something went wrong</h2>
            <p className="text-red-600 mb-4">{this.state.error?.message || 'Unknown error'}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface DeveloperOutreach {
  id: number;
  developer_name: string;
  contact_email: string;
  contact_person: string;
  phone: string;
  status: 'not_contacted' | 'contacted' | 'follow_up_1' | 'follow_up_2' | 'interested' | 'uploaded' | 'not_interested';
  last_contact_date: string;
  notes: string;
  properties_uploaded: number;
  created_at: string;
}

function DeveloperOutreachContent() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDeveloper, setSelectedDeveloper] = useState<DeveloperOutreach | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  const { data: outreach = [], isLoading, error, isError } = useQuery({
    queryKey: ['developer-outreach'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/admin/developer-outreach', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        // API endpoint doesn't exist or returned error
        if (response.status === 404) {
          throw new Error('Developer outreach API not configured. This feature requires backend setup.');
        }
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      // Ensure we always return an array
      if (!Array.isArray(data)) {
        console.warn('Developer outreach API returned non-array:', data);
        return [];
      }

      return data;
    },
    retry: false // Don't retry if endpoint doesn't exist
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<DeveloperOutreach>) => {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (data.developer_name) params.append('developer_name', data.developer_name);
      if (data.contact_email) params.append('contact_email', data.contact_email);
      if (data.contact_person) params.append('contact_person', data.contact_person);
      if (data.phone) params.append('phone', data.phone);
      if (data.status) params.append('status', data.status);
      if (data.notes) params.append('notes', data.notes);

      const response = await fetch(`/api/v1/admin/developer-outreach?${params.toString()}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to create outreach record');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['developer-outreach'] });
      setSelectedDeveloper(null);
      setShowAddModal(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<DeveloperOutreach> & { id: number }) => {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (data.developer_name) params.append('developer_name', data.developer_name);
      if (data.contact_email) params.append('contact_email', data.contact_email);
      if (data.contact_person) params.append('contact_person', data.contact_person);
      if (data.phone) params.append('phone', data.phone);
      if (data.status) params.append('status', data.status);
      if (data.notes) params.append('notes', data.notes);
      if (data.last_contact_date) params.append('last_contact_date', data.last_contact_date);

      const response = await fetch(`/api/v1/admin/developer-outreach/${data.id}?${params.toString()}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to update outreach record');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['developer-outreach'] });
      setSelectedDeveloper(null);
      setShowAddModal(false);
    }
  });

  // Safely ensure outreach is an array before filtering
  const safeOutreach = Array.isArray(outreach) ? outreach : [];

  // Filter developers based on search
  const filteredOutreach = safeOutreach.filter((dev: DeveloperOutreach) =>
    dev?.developer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dev?.contact_person?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dev?.contact_email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const statusColors = {
    not_contacted: 'bg-gray-100 text-gray-800',
    contacted: 'bg-blue-100 text-blue-800',
    follow_up_1: 'bg-yellow-100 text-yellow-800',
    follow_up_2: 'bg-orange-100 text-orange-800',
    interested: 'bg-green-100 text-green-800',
    uploaded: 'bg-purple-100 text-purple-800',
    not_interested: 'bg-red-100 text-red-800'
  };

  const statusLabels = {
    not_contacted: 'Not Contacted',
    contacted: 'Contacted',
    follow_up_1: 'Follow-up 1',
    follow_up_2: 'Follow-up 2',
    interested: 'Interested',
    uploaded: 'Data Uploaded',
    not_interested: 'Not Interested'
  };

  const stats = {
    total: filteredOutreach.length,
    notContacted: filteredOutreach.filter(d => d.status === 'not_contacted').length,
    inProgress: filteredOutreach.filter(d => ['contacted', 'follow_up_1', 'follow_up_2', 'interested'].includes(d.status)).length,
    uploaded: filteredOutreach.filter(d => d.status === 'uploaded').length,
    totalProperties: filteredOutreach.reduce((sum, d) => sum + (d.properties_uploaded || 0), 0)
  };

  const formatWhatsAppNumber = (phone: string) => {
    if (!phone) return '';
    
    // Split by common separators to handle multiple contacts
    const parts = phone.split(/[|,;]/);
    
    // Find the first part that contains a valid phone number
    for (const part of parts) {
      // Remove all non-digits first
      const digitsOnly = part.replace(/\D/g, '');
      
      // Look for UAE mobile pattern: starts with 5, has 9 digits total
      let num = '';
      
      // Try different UAE formats
      if (digitsOnly.match(/^00971([5][0-9]{8})$/)) {
        num = digitsOnly.substring(5); // Remove 00971
      } else if (digitsOnly.match(/^971([5][0-9]{8})$/)) {
        num = digitsOnly.substring(3); // Remove 971
      } else if (digitsOnly.match(/^\+?971([5][0-9]{8})$/)) {
        num = digitsOnly.substring(3); // Remove 971
      } else if (digitsOnly.match(/^0([5][0-9]{8})$/)) {
        num = digitsOnly.substring(1); // Remove leading 0
      } else if (digitsOnly.match(/^([5][0-9]{8})$/)) {
        num = digitsOnly; // Already clean
      }
      
      // Validate we have exactly 9 digits starting with 5
      if (num.length === 9 && num.startsWith('5')) {
        return '971' + num;
      }
    }
    
    return '';
  };

  // Show error state
  if (isError) {
    return (
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Developer Outreach</h1>
          <p className="text-gray-600 mt-1">Track developer partnerships and inventory acquisition</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <span className="text-3xl">⚠️</span>
            <div>
              <h3 className="font-semibold text-yellow-800 text-lg">Feature Not Available</h3>
              <p className="text-yellow-700 mt-1">
                {error instanceof Error ? error.message : 'Could not load developer outreach data.'}
              </p>
              <p className="text-yellow-600 mt-3 text-sm">
                The developer outreach tracking feature requires a backend API endpoint that hasn't been configured yet.
              </p>
              <button
                onClick={() => queryClient.invalidateQueries({ queryKey: ['developer-outreach'] })}
                className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Developer Outreach</h1>
            <p className="text-gray-600 mt-1">Track developer partnerships and inventory acquisition</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            + Add Developer
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="text-sm font-medium text-gray-500 mb-1">Total Developers</div>
            <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="text-sm font-medium text-gray-500 mb-1">Not Contacted</div>
            <div className="text-3xl font-bold text-gray-600">{stats.notContacted}</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="text-sm font-medium text-gray-500 mb-1">In Progress</div>
            <div className="text-3xl font-bold text-yellow-600">{stats.inProgress}</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="text-sm font-medium text-gray-500 mb-1">Data Uploaded</div>
            <div className="text-3xl font-bold text-green-600">{stats.uploaded}</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="text-sm font-medium text-gray-500 mb-1">Properties Added</div>
            <div className="text-3xl font-bold text-purple-600">{stats.totalProperties}</div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="🔍 Search developers by name, contact person, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-6 py-4 text-lg border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-6">
          <a
            href={`${window.location.protocol}//${window.location.hostname}:8000/templates/developer_outreach.html`}
            target="_blank"
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all font-medium shadow-md"
          >
            📧 View Email Templates
          </a>
          
          <a
            href={`${window.location.protocol}//${window.location.hostname}:8000/templates/developer_portal.html`}
            target="_blank"
            className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all font-medium shadow-md"
          >
            🚀 Developer Upload Portal
          </a>
          
          <button
            onClick={() => {
              const notContacted = filteredOutreach.filter(d => d.status === 'not_contacted');
              const emails = notContacted.map(d => d.contact_email).join(',');
              window.location.href = `mailto:${emails}?subject=Partnership Opportunity - UAE Property Platform`;
            }}
            className="px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
          >
            📮 Bulk Email ({stats.notContacted} developers)
          </button>
        </div>

        {/* Outreach Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Developer
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Contact Info
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Last Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Properties
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      Loading developers...
                    </td>
                  </tr>
                ) : filteredOutreach.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="text-gray-400 mb-4">
                        {searchTerm ? 'No developers match your search' : 'No developers tracked yet'}
                      </div>
                      {!searchTerm && (
                        <button
                          onClick={() => setShowAddModal(true)}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          Add your first developer
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredOutreach.map((dev) => (
                    <tr key={dev.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">{dev.developer_name}</div>
                        {dev.contact_person && (
                          <div className="text-sm text-gray-500">{dev.contact_person}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{dev.contact_email}</div>
                        {dev.phone && (
                          <div className="text-sm text-gray-500">{dev.phone}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${statusColors[dev.status]}`}>
                          {statusLabels[dev.status]}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {dev.last_contact_date ? new Date(dev.last_contact_date).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">
                          {dev.properties_uploaded || 0}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setSelectedDeveloper(dev)}
                            className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors font-medium"
                          >
                            ✏️ Update
                          </button>
                          <a
                            href={`mailto:${dev.contact_email}?subject=UAE Property Platform Partnership`}
                            className="px-3 py-1 text-sm text-green-600 hover:bg-green-50 rounded transition-colors font-medium"
                          >
                            📧 Email
                          </a>
                          {dev.phone && (
                            <a
                              href={`https://wa.me/${formatWhatsAppNumber(dev.phone)}?text=Hi ${dev.contact_person || ''}, I hope this message finds you well. I'd like to inquire about your current available inventory and any upcoming launches. Could you please share the details? This is Siyamak Sasani a broker with EXP Dubai and Canada`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1 text-sm text-emerald-600 hover:bg-emerald-50 rounded transition-colors font-medium"
                            >
                              💬 WhatsApp
                            </a>
                          )}
                          <button
                            onClick={() => {
                              // Handle special offers
                              toast.success(`Special offers for ${dev.developer_name}`, { icon: '🎁' });
                            }}
                            className="px-3 py-1 text-sm text-orange-600 hover:bg-orange-50 rounded transition-colors font-medium"
                          >
                            🎁 Sp. Offers
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || selectedDeveloper) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {selectedDeveloper ? 'Update Developer' : 'Add Developer'}
            </h2>
            
            <form id="developer-form" onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const data = {
                developer_name: formData.get('developer_name') as string,
                contact_email: formData.get('contact_email') as string,
                contact_person: formData.get('contact_person') as string || undefined,
                phone: formData.get('phone') as string || undefined,
                status: formData.get('status') as string,
                notes: formData.get('notes') as string || undefined,
              };

              if (selectedDeveloper) {
                // Update existing
                updateMutation.mutate({ ...data, id: selectedDeveloper.id, status: data.status as DeveloperOutreach['status'] });
              } else {
                // Create new
                createMutation.mutate({ ...data, status: data.status as DeveloperOutreach['status'] });
              }
            }}>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Developer Name</label>
                  <input
                    name="developer_name"
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Emaar Properties"
                    defaultValue={selectedDeveloper?.developer_name}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contact Person</label>
                    <input
                      name="contact_person"
                      type="text"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="John Smith"
                      defaultValue={selectedDeveloper?.contact_person}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      name="phone"
                      type="tel"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+971 50 123 4567"
                      defaultValue={selectedDeveloper?.phone}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    name="contact_email"
                    type="email"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="partnerships@developer.com"
                    defaultValue={selectedDeveloper?.contact_email}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    name="status"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    defaultValue={selectedDeveloper?.status || 'not_contacted'}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    name="notes"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Meeting notes, follow-up details, etc."
                    defaultValue={selectedDeveloper?.notes}
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setSelectedDeveloper(null);
                  }}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending || createMutation.isPending}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
                >
                  {(updateMutation.isPending || createMutation.isPending) ? 'Saving...' : (selectedDeveloper ? 'Update' : 'Add') + ' Developer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Default export with error boundary wrapper
export default function DeveloperOutreachPage() {
  return (
    <OutreachErrorBoundary>
      <DeveloperOutreachContent />
    </OutreachErrorBoundary>
  );
}