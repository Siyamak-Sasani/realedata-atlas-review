import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiService } from '../services/api';
import type { Developer } from '../types';
import toast from 'react-hot-toast';

export function DevelopersPage() {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [developerToDelete, setDeveloperToDelete] = useState<number | null>(null);
  const [selectedDevelopers, setSelectedDevelopers] = useState<number[]>([]);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [primaryDeveloperId, setPrimaryDeveloperId] = useState<number | null>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResults, setScrapeResults] = useState<any>(null);

  // Auto-open Add modal if navigated from Dashboard
  useEffect(() => {
    if (location.state?.openAddModal) {
      setShowAddModal(true);
      // Clear the state so modal doesn't reopen on subsequent navigations
      window.history.replaceState({}, document.title);
    }
  }, [location]);
  
  const [addForm, setAddForm] = useState({
    name: '',
    tier: '1',
    category: 'Luxury',
    contact: '',
    company: ''
  });

  const queryClient = useQueryClient();

  const { data: developers, isLoading } = useQuery({
    queryKey: ['developers'],
    queryFn: () => apiService.getDevelopers(),
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache in memory
  });

  const addMutation = useMutation({
    mutationFn: async (data: typeof addForm) => {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('tier', data.tier);
      formData.append('category', data.category);
      formData.append('contact', data.contact);
      formData.append('company', data.company || data.name);
      formData.append('active', '1');
      formData.append('trust_score', '8');

      const response = await fetch('/api/v1/developers', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create developer');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['developers'] });
      setShowAddModal(false);
      setAddForm({ name: '', tier: '1', category: 'Luxury', contact: '', company: '' });
      toast.success('Developer added successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to add developer: ${error.message}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/developers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Delete failed:', error);
        throw new Error(`Failed to delete developer: ${error}`);
      }

      return response.json();
    },
    onSuccess: () => {
      // Force refetch from server
      queryClient.invalidateQueries({ queryKey: ['developers'] });
      queryClient.refetchQueries({ queryKey: ['developers'] });
      setShowDeleteConfirm(false);
      setDeveloperToDelete(null);
      toast.success('Developer deleted successfully!');
    },
    onError: (error: Error) => {
      console.error('Delete mutation error:', error);
      toast.error(`Failed to delete developer: ${error.message}`);
    }
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim()) {
      toast.error('Please enter a developer name');
      return;
    }
    addMutation.mutate(addForm);
  };

  const handleDeleteClick = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDeveloperToDelete(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (developerToDelete) {
      deleteMutation.mutate(developerToDelete);
    }
  };

  const handleMergeDevelopers = async () => {
    if (!primaryDeveloperId) {
      toast.error('Please select a primary developer');
      return;
    }

    const mergeIds = selectedDevelopers.filter(id => id !== primaryDeveloperId);

    if (mergeIds.length === 0) {
      toast.error('Need at least 2 developers to merge');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/admin/developers/merge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          primary_developer_id: primaryDeveloperId,
          merge_developer_ids: mergeIds
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success(
          `Successfully merged ${result.merged_count} developers! Primary: ${result.primary_developer.name}`,
          { duration: 5000 }
        );

        setShowMergeModal(false);
        setSelectedDevelopers([]);
        setPrimaryDeveloperId(null);

        queryClient.invalidateQueries({ queryKey: ['developers'] });
        queryClient.refetchQueries({ queryKey: ['developers'] });
      } else {
        toast.error(`Merge failed: ${result.message || 'Unknown error'}`);
      }
    } catch (error: any) {
      console.error('Merge error:', error);
      toast.error(`Merge failed: ${error.message}`);
    }
  };

  const handleScrapeTopDevelopers = async () => {
    if (!confirm('This will scrape off-plan listings from top 15 UAE developers. This may take a few minutes. Continue?')) return;

    try {
      setScraping(true);
      setScrapeResults(null);
      const token = localStorage.getItem('token');

      const response = await fetch('/api/v1/admin/scrape/top-developers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Scraping failed');
      }

      const data = await response.json();
      setScrapeResults(data);
      toast.success('Scraping completed! Check the results below.');
    } catch (error: any) {
      console.error('Scraping error:', error);
      toast.error(`Scraping failed: ${error.message || error}`);
    } finally {
      setScraping(false);
    }
  };

  const handleImportListings = async (properties: any) => {
    try {
      const token = localStorage.getItem('token');

      const response = await fetch('/api/v1/admin/import-scraped-listings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(properties)
      });

      if (!response.ok) {
        throw new Error('Import failed');
      }

      const data = await response.json();
      toast.success(`Successfully imported ${data.total_imported} listings! Duplicates skipped: ${data.total_duplicates}`);
      setScrapeResults(null);

      // Refresh developers list
      queryClient.invalidateQueries({ queryKey: ['developers'] });
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(`Import failed: ${error.message || error}`);
    }
  };

  const toggleDeveloperSelection = (id: number) => {
    if (selectedDevelopers.includes(id)) {
      setSelectedDevelopers(selectedDevelopers.filter(devId => devId !== id));
    } else {
      setSelectedDevelopers([...selectedDevelopers, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedDevelopers.length === filteredDevelopers.length) {
      setSelectedDevelopers([]);
    } else {
      setSelectedDevelopers(filteredDevelopers.map(d => d.id));
    }
  };

  // Filter and sort developers
  const filteredDevelopers = developers
    ?.filter((dev) => {
      const matchesSearch = dev.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesTier = tierFilter ? dev.tier.toString() === tierFilter : true;
      return matchesSearch && matchesTier;
    })
    ?.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'listings':
          return (b.listing_count || 0) - (a.listing_count || 0);
        case 'tier':
          return a.tier - b.tier;
        default:
          return 0;
      }
    }) || [];

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Developers</h1>
          <p className="text-gray-600 mt-2">Manage all property developers</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleScrapeTopDevelopers}
            disabled={scraping}
            className="px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {scraping ? '🔄 Scraping...' : '🌐 Scrape Developers'}
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
          >
            + Add Developer
          </button>
        </div>
      </div>

      {/* Scrape Results */}
      {scrapeResults && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-bold text-green-800">✅ Scraping Complete!</h3>
              <p className="text-green-700 mt-2">
                Extracted <strong>{scrapeResults.total_properties_extracted}</strong> properties from <strong>{scrapeResults.total_developers_scraped}</strong> developers
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(scrapeResults.by_developer || {}).map(([dev, count]: [string, any]) => (
                  <span key={dev} className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                    {dev}: {count}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleImportListings(scrapeResults.properties)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
              >
                Import to Database
              </button>
              <button
                onClick={() => setScrapeResults(null)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters and Selection Controls */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
          />
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
          >
            <option value="">All Tiers</option>
            <option value="1">Tier 1 (Premium)</option>
            <option value="2">Tier 2 (Standard)</option>
            <option value="3">Tier 3 (Basic)</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
          >
            <option value="name">Name (A-Z)</option>
            <option value="listings">Most Listings</option>
            <option value="tier">Tier</option>
          </select>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="font-medium">{filteredDevelopers.length}</span> developers
          </div>
        </div>
        
        {/* Selection Controls */}
        <div className="flex items-center gap-3 mt-4 pt-4 border-t">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedDevelopers.length === filteredDevelopers.length && filteredDevelopers.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
            />
            <span className="text-sm text-gray-700">Select All</span>
          </label>
          
          {selectedDevelopers.length > 0 && (
            <span className="text-sm text-gray-600">
              {selectedDevelopers.length} selected
            </span>
          )}
          
          {selectedDevelopers.length > 1 && (
            <button
              onClick={() => {
                setPrimaryDeveloperId(selectedDevelopers[0]);
                setShowMergeModal(true);
              }}
              className="ml-auto bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold px-4 py-2 rounded-lg transition-all transform hover:scale-105 shadow-lg text-sm"
            >
              🔀 Merge {selectedDevelopers.length} Developers
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-500">Loading developers...</div>
        </div>
      )}

      {/* Developer Cards Grid */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDevelopers.map((dev) => (
            <DeveloperCard 
              key={dev.id} 
              developer={dev} 
              onDelete={handleDeleteClick}
              isSelected={selectedDevelopers.includes(dev.id)}
              onToggleSelect={toggleDeveloperSelection}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredDevelopers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <div className="text-gray-500 text-lg">No developers found</div>
          <p className="text-gray-400 mt-2">Try adjusting your filters</p>
        </div>
      )}

      {/* Add Developer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-6">Add New Developer</h2>
            <form onSubmit={handleAddSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Developer Name *
                  </label>
                  <input
                    type="text"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                    placeholder="Enter developer name"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tier
                  </label>
                  <select
                    value={addForm.tier}
                    onChange={(e) => setAddForm({ ...addForm, tier: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                  >
                    <option value="1">Tier 1 (Premium)</option>
                    <option value="2">Tier 2 (Standard)</option>
                    <option value="3">Tier 3 (Basic)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={addForm.category}
                    onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                    placeholder="e.g., Luxury, Affordable, Mixed-Use"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact
                  </label>
                  <input
                    type="text"
                    value={addForm.contact}
                    onChange={(e) => setAddForm({ ...addForm, contact: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                    placeholder="Phone or email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={addForm.company}
                    onChange={(e) => setAddForm({ ...addForm, company: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600"
                    placeholder="Company name (optional)"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="flex-1 px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  {addMutation.isPending ? 'Adding...' : 'Add Developer'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300"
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
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-4">Confirm Delete</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this developer? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
                className="flex-1 px-6 py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeveloperToDelete(null);
                }}
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Merge Developers Modal */}
      {showMergeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border-2 border-orange-500 rounded-2xl p-8 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-orange-500 mb-4">
              🔀 Merge Developers
            </h2>
            
            <p className="text-white mb-4">
              Merging {selectedDevelopers.length} developers. Select which one to keep as primary:
            </p>
            
            {/* List of selected developers */}
            <div className="space-y-3 mb-6">
              {developers
                ?.filter(d => selectedDevelopers.includes(d.id))
                .map(dev => (
                  <label
                    key={dev.id}
                    className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      primaryDeveloperId === dev.id
                        ? 'border-orange-500 bg-orange-500/20'
                        : 'border-gray-600 hover:border-gray-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="primary"
                      checked={primaryDeveloperId === dev.id}
                      onChange={() => setPrimaryDeveloperId(dev.id)}
                      className="mr-3"
                    />
                    <span className="text-white font-semibold">{dev.name}</span>
                    <span className="text-gray-400 ml-2">(Tier {dev.tier})</span>
                    {dev.contact && (
                      <div className="text-sm text-gray-400 mt-1 ml-7">
                        Contacts: {dev.contact}
                      </div>
                    )}
                  </label>
                ))}
            </div>
            
            <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4 mb-6">
              <p className="text-yellow-300 text-sm">
                <strong>⚠️ This will:</strong>
              </p>
              <ul className="text-yellow-300 text-sm mt-2 space-y-1 ml-4">
                <li>• Keep the selected primary developer</li>
                <li>• Merge all contacts into the primary</li>
                <li>• Update all properties to point to primary</li>
                <li>• Delete the other selected developers</li>
                <li>• This action cannot be undone!</li>
              </ul>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowMergeModal(false);
                  setPrimaryDeveloperId(null);
                }}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleMergeDevelopers}
                disabled={!primaryDeveloperId}
                className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors"
              >
                Merge Developers
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DeveloperCard({ 
  developer, 
  onDelete, 
  isSelected, 
  onToggleSelect 
}: { 
  developer: Developer; 
  onDelete: (id: number, e: React.MouseEvent) => void;
  isSelected: boolean;
  onToggleSelect: (id: number) => void;
}) {
  const tierClass =
    developer.tier === 1 ? 'tier-gold' : developer.tier === 2 ? 'tier-silver' : 'tier-bronze';
  const tierName = developer.tier === 1 ? 'Premium' : developer.tier === 2 ? 'Standard' : 'Basic';

  return (
    <div className={`relative bg-white rounded-lg shadow hover:-translate-y-1 hover:shadow-lg transition-all ${isSelected ? 'ring-2 ring-orange-500' : ''}`}>
      <div className={`${tierClass} p-6`}>
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-start gap-3 flex-1">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(developer.id)}
              className="mt-1 w-4 h-4 rounded border-gray-300 text-orange-600 focus:ring-orange-600"
              onClick={(e) => e.stopPropagation()}
            />
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 mb-1">{developer.name}</h3>
              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                  Tier {developer.tier} - {tierName}
                </span>
                {developer.active || developer.status === 1 ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">Active</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-800 rounded">Inactive</span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(developer.id, e);
            }}
            className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
          >
            Delete
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-2xl font-bold text-blue-600">{developer.listing_count || 0}</div>
            <div className="text-xs text-gray-600">Listings</div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-700">{developer.category || 'General'}</div>
            <div className="text-xs text-gray-600">Category</div>
          </div>
        </div>

        {developer.contact && (
          <div className="text-sm text-gray-600 mb-2">
            <span className="font-medium">Contact:</span> {developer.contact}
          </div>
        )}

        <div className="flex gap-2 mt-4 pt-4 border-t">
          <Link to={`/developers/${developer.id}`} className="flex-1">
            <button className="w-full px-3 py-2 bg-primary-600 text-white text-sm rounded hover:bg-primary-700 transition-colors">
              View Details
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
