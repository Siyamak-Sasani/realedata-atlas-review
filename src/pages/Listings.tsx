import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Search, X, Trash2, Eye, Filter, Check, Download, FileSpreadsheet, Upload, Loader2 } from 'lucide-react';
import { useBulkOperations } from '../hooks/useBulkOperations';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import BulkActionBar from '../components/BulkActionBar';
import BulkEditModal from '../components/BulkEditModal';
import KeyboardShortcutsModal from '../components/KeyboardShortcutsModal';
import { exportToCSV, exportToExcel, formatPropertiesForExport } from '../utils/exportUtils';
import { apiService } from '../services/api';
import type { GroupedAreas, DubaiArea } from '../types';

interface Listing {
  id: string;
  developer: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number;
  price_aed: number;
  property_type: string;
  unit_number?: string;
  building_name?: string;
  floor_number?: string;
  dld_enriched?: boolean;
  dld_verified?: boolean;
  dld_building_id?: string;
  data_quality_flag?: string;
}

interface ListingsResponse {
  listings: Listing[];
  total: number;
  page: number;
  limit: number;
}

const Listings = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [dldVerifiedFilter, setDldVerifiedFilter] = useState(false);
  const [dldEnrichedFilter, setDldEnrichedFilter] = useState(false);

  // New comprehensive filters
  const [selectedBedrooms, setSelectedBedrooms] = useState<number[]>([]);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Dubai areas from API
  const [groupedAreas, setGroupedAreas] = useState<GroupedAreas | null>(null);
  const [areasLoading, setAreasLoading] = useState(true);

  // Fetch grouped areas on mount
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const areas = await apiService.getGroupedAreas();
        setGroupedAreas(areas);
      } catch (error) {
        console.error('Failed to fetch areas:', error);
      } finally {
        setAreasLoading(false);
      }
    };
    fetchAreas();
  }, []);

  // Build flat list of all area names for toggle logic
  const getAllAreaNames = (): string[] => {
    if (!groupedAreas) return [];
    return [
      ...groupedAreas.tier1.map(a => a.name),
      ...groupedAreas.tier2.map(a => a.name),
      ...groupedAreas.tier3.map(a => a.name),
      ...groupedAreas.developer_community.map(a => a.name),
      ...groupedAreas.waterfront.map(a => a.name),
      ...groupedAreas.traditional.map(a => a.name),
      ...groupedAreas.corridor.map(a => a.name),
    ];
  };

  // Format yield for display
  const formatYield = (area: DubaiArea): string => {
    if (area.yieldMin && area.yieldMax) {
      return `${area.yieldMin}-${area.yieldMax}%`;
    }
    return '';
  };

  // Sorting state
  const [sortBy, setSortBy] = useState<{column: string, direction: 'asc' | 'desc'} | null>(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const batchId = searchParams.get('batch_id');
  const limit = 20;
  
  // Bulk operations hook
  const {
    selectedIds,
    isLoading: bulkLoading,
    toggleSelection,
    toggleAll,
    clearSelection,
    bulkDelete,
    bulkEdit
  } = useBulkOperations();

  // Keyboard shortcuts hook
  const { showHelp, setShowHelp } = useKeyboardShortcuts();

  useEffect(() => {
    fetchListings();
  }, [page, search, batchId, dldVerifiedFilter, dldEnrichedFilter, selectedBedrooms, selectedPropertyTypes, selectedLocations, minPrice, maxPrice, sortBy]);

  const fetchListings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (search) params.append('search', search);
      if (batchId) params.append('batch_id', batchId);
      if (dldVerifiedFilter) params.append('dld_verified', 'true');
      if (dldEnrichedFilter) params.append('dld_enriched', 'true');

      // New filters
      if (selectedBedrooms.length > 0) {
        selectedBedrooms.forEach(bedroom => params.append('bedrooms', bedroom.toString()));
      }
      if (selectedPropertyTypes.length > 0) {
        selectedPropertyTypes.forEach(type => params.append('property_type', type));
      }
      if (selectedLocations.length > 0 && !selectedLocations.includes('All Dubai')) {
        selectedLocations.forEach(location => params.append('location', location));
      }
      if (minPrice) params.append('min_price', minPrice);
      if (maxPrice) params.append('max_price', maxPrice);

      // Sorting parameters
      if (sortBy) {
        params.append('sort_by', sortBy.column);
        params.append('sort_direction', sortBy.direction);
      }

      const response = await axios.get<ListingsResponse>(
        `/api/v1/admin/listings?${params.toString()}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      setListings(response.data.listings);
      setTotal(response.data.total);
      setLoading(false);
    } catch (error: any) {
      console.error('Error fetching listings:', error);
      toast.error('Failed to load listings');
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const handleClearFilter = () => {
    searchParams.delete('batch_id');
    setSearchParams(searchParams);
    setPage(1);
  };

  const handleLocationToggle = (location: string) => {
    const allAreas = getAllAreaNames();

    if (location === 'All Dubai') {
      // If All Dubai is clicked
      if (selectedLocations.includes('All Dubai')) {
        // Deselect all
        setSelectedLocations([]);
      } else {
        // Select all locations
        setSelectedLocations(['All Dubai', ...allAreas]);
      }
    } else {
      // Regular location toggle
      setSelectedLocations(prev => {
        const newLocations = prev.includes(location)
          ? prev.filter(l => l !== location)
          : [...prev, location];

        // If all locations are selected, add "All Dubai"
        const allSelected = allAreas.every(a => newLocations.includes(a));

        if (allSelected && !newLocations.includes('All Dubai')) {
          return [...newLocations, 'All Dubai'];
        } else if (!allSelected && newLocations.includes('All Dubai')) {
          // If not all selected but "All Dubai" is checked, remove it
          return newLocations.filter(l => l !== 'All Dubai');
        }

        return newLocations;
      });
    }
    setPage(1);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/v1/admin/listings/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      toast.success('Listing deleted');
      fetchListings();
    } catch (error) {
      toast.error('Failed to delete listing');
    }
  };

  const handleBulkEditSubmit = async (updates: any) => {
    await bulkEdit(updates, () => {
      setShowBulkEditModal(false);
      fetchListings();
    });
  };

  const handleBulkDeleteClick = async () => {
    await bulkDelete(() => {
      fetchListings();
    });
  };

  const allListingIds = listings.map(l => parseInt(l.id));

  const handleExportCSV = () => {
    const dataToExport = selectedIds.length > 0
      ? listings.filter(l => selectedIds.includes(parseInt(l.id)))
      : listings;
    
    const formattedData = formatPropertiesForExport(dataToExport);
    exportToCSV(formattedData, 'properties');
  };

  const handleExportExcel = () => {
    const dataToExport = selectedIds.length > 0
      ? listings.filter(l => selectedIds.includes(parseInt(l.id)))
      : listings;

    const formattedData = formatPropertiesForExport(dataToExport);
    exportToExcel(formattedData, 'properties');
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ['.csv', '.xlsx', '.xls'];
      const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

      if (!validTypes.includes(fileExt)) {
        toast.error('Please upload a CSV or Excel file (.csv, .xlsx, .xls)');
        event.target.value = '';
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    try {
      setUploading(true);
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post('/api/v1/upload', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.status === 'success') {
        toast.success(`Upload successful! Created ${response.data.listings_created} listings. Geocoded: ${response.data.geocoded_success} successful, ${response.data.geocoded_failed} failed.`);
        setSelectedFile(null);
        // Reset file input
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        // Refresh listings
        fetchListings();
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to upload file';
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleSort = (column: string) => {
    setSortBy(prev => {
      if (prev?.column === column) {
        return { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { column, direction: 'asc' };
    });
  };

  // Server-side sorting - no client-side sorting needed
  const sortedListings = listings;

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Listings</h1>
          <p className="text-gray-600 mt-2">View and manage all property listings</p>
        </div>
        <button
          onClick={() => setShowHelp(true)}
          className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm flex items-center gap-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          title="Keyboard shortcuts"
        >
          ⌨️ Press <kbd className="px-2 py-0.5 bg-gray-100 rounded text-xs font-mono">?</kbd> for shortcuts
        </button>
      </div>

      {/* Upload Listings Section */}
      <div className="mb-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <Upload className="w-6 h-6 text-emerald-600" />
          <div>
            <h2 className="text-xl font-bold text-gray-900">Upload Property Listings</h2>
            <p className="text-sm text-gray-600">Upload CSV or Excel files to add new listings to your database</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <input
              id="file-upload"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2.5 file:px-5
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-emerald-100 file:text-emerald-700
                hover:file:bg-emerald-200
                file:cursor-pointer cursor-pointer
                border border-gray-300 rounded-lg"
            />
            {selectedFile && (
              <p className="mt-2 text-sm text-emerald-700 font-medium">
                Selected: {selectedFile.name}
              </p>
            )}
          </div>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload File
              </>
            )}
          </button>
        </div>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>Supported formats:</strong> CSV, Excel (.xlsx, .xls) |
            <strong> Max size:</strong> 10MB |
            <strong> Auto-geocoding:</strong> Properties are automatically geocoded during upload
          </p>
        </div>
      </div>

      {/* Batch Filter Badge */}
      {batchId && (
        <div className="mb-4">
          <div className="inline-flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
            <Filter className="w-5 h-5 text-blue-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-blue-900">Filtered by Recent Upload</p>
              <p className="text-xs text-blue-700">Showing {total} properties from batch upload</p>
            </div>
            <button
              onClick={handleClearFilter}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
            >
              <X className="w-4 h-4" />
              Clear Filter
            </button>
          </div>
        </div>
      )}

      {/* Search Bar & Export Buttons */}
      <div className="mb-6 space-y-3">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search by developer, location, or ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-search-input
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </div>

        {/* DLD Filters */}
        <div className="flex gap-4 items-center">
          <span className="text-sm font-medium text-gray-700">🏛️ DLD Filters:</span>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={dldVerifiedFilter}
              onChange={(e) => {
                setDldVerifiedFilter(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">DLD Verified Only ({total} found)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={dldEnrichedFilter}
              onChange={(e) => {
                setDldEnrichedFilter(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">DLD Enriched Only</span>
          </label>
          {(dldVerifiedFilter || dldEnrichedFilter) && (
            <button
              onClick={() => {
                setDldVerifiedFilter(false);
                setDldEnrichedFilter(false);
                setPage(1);
              }}
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              Clear DLD Filters
            </button>
          )}
        </div>

        {/* Comprehensive Property Filters */}
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 mb-3"
          >
            <Filter className="w-4 h-4" />
            {showFilters ? 'Hide' : 'Show'} Property Filters
            {(selectedBedrooms.length > 0 || selectedPropertyTypes.length > 0 || selectedLocations.length > 0 || minPrice || maxPrice) && (
              <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                {selectedBedrooms.length + selectedPropertyTypes.length + selectedLocations.length + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0)} active
              </span>
            )}
          </button>

          {showFilters && (
            <div className="space-y-4">
              {/* Bedrooms Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bedrooms</label>
                <div className="flex flex-wrap gap-2">
                  {[{label: 'Studio', value: 0}, {label: '1BR', value: 1}, {label: '2BR', value: 2}, {label: '3BR', value: 3},
                    {label: '4BR', value: 4}, {label: '5BR', value: 5}, {label: '6BR', value: 6}, {label: '7BR', value: 7}, {label: '8BR', value: 8}].map(({label, value}) => (
                    <label key={value} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                      style={{backgroundColor: selectedBedrooms.includes(value) ? '#EBF5FF' : 'white', borderColor: selectedBedrooms.includes(value) ? '#3B82F6' : '#E5E7EB'}}>
                      <input
                        type="checkbox"
                        checked={selectedBedrooms.includes(value)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBedrooms([...selectedBedrooms, value]);
                          } else {
                            setSelectedBedrooms(selectedBedrooms.filter(b => b !== value));
                          }
                          setPage(1);
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium" style={{color: selectedBedrooms.includes(value) ? '#1E40AF' : '#374151'}}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Locations Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Locations</label>
                {areasLoading ? (
                  <div className="flex items-center gap-2 p-4">
                    <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                    <span className="text-sm text-gray-500">Loading areas...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* All Dubai Option */}
                    <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                      style={{backgroundColor: selectedLocations.includes('All Dubai') ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes('All Dubai') ? '#3B82F6' : '#E5E7EB'}}>
                      <input
                        type="checkbox"
                        checked={selectedLocations.includes('All Dubai')}
                        onChange={() => handleLocationToggle('All Dubai')}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm font-semibold" style={{color: selectedLocations.includes('All Dubai') ? '#1E40AF' : '#374151'}}>All Dubai</span>
                    </label>

                    {groupedAreas && (
                      <>
                        {/* Tier 1 - Premium Areas */}
                        {groupedAreas.tier1.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">Premium Areas</h5>
                            <div className="flex flex-wrap gap-2">
                              {groupedAreas.tier1.map(area => (
                                <label key={area.name} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                                  style={{backgroundColor: selectedLocations.includes(area.name) ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes(area.name) ? '#3B82F6' : '#E5E7EB'}}>
                                  <input
                                    type="checkbox"
                                    checked={selectedLocations.includes(area.name)}
                                    onChange={() => handleLocationToggle(area.name)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <span className="text-sm font-medium" style={{color: selectedLocations.includes(area.name) ? '#1E40AF' : '#374151'}}>
                                    {area.name}
                                    {formatYield(area) && <span className="ml-1 text-xs text-green-600">({formatYield(area)})</span>}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Tier 2 - High Demand Areas */}
                        {groupedAreas.tier2.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">High Demand Areas</h5>
                            <div className="flex flex-wrap gap-2">
                              {groupedAreas.tier2.map(area => (
                                <label key={area.name} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                                  style={{backgroundColor: selectedLocations.includes(area.name) ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes(area.name) ? '#3B82F6' : '#E5E7EB'}}>
                                  <input
                                    type="checkbox"
                                    checked={selectedLocations.includes(area.name)}
                                    onChange={() => handleLocationToggle(area.name)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <span className="text-sm font-medium" style={{color: selectedLocations.includes(area.name) ? '#1E40AF' : '#374151'}}>
                                    {area.name}
                                    {formatYield(area) && <span className="ml-1 text-xs text-green-600">({formatYield(area)})</span>}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Tier 3 - Emerging Areas */}
                        {groupedAreas.tier3.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2">Emerging Areas (High Yield)</h5>
                            <div className="flex flex-wrap gap-2">
                              {groupedAreas.tier3.map(area => (
                                <label key={area.name} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                                  style={{backgroundColor: selectedLocations.includes(area.name) ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes(area.name) ? '#3B82F6' : '#E5E7EB'}}>
                                  <input
                                    type="checkbox"
                                    checked={selectedLocations.includes(area.name)}
                                    onChange={() => handleLocationToggle(area.name)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <span className="text-sm font-medium" style={{color: selectedLocations.includes(area.name) ? '#1E40AF' : '#374151'}}>
                                    {area.name}
                                    {formatYield(area) && <span className="ml-1 text-xs text-green-600">({formatYield(area)})</span>}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Developer Communities */}
                        {groupedAreas.developer_community.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-purple-700 uppercase tracking-wide mb-2">Developer Communities</h5>
                            <div className="flex flex-wrap gap-2">
                              {groupedAreas.developer_community.map(area => (
                                <label key={area.name} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                                  style={{backgroundColor: selectedLocations.includes(area.name) ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes(area.name) ? '#3B82F6' : '#E5E7EB'}}>
                                  <input
                                    type="checkbox"
                                    checked={selectedLocations.includes(area.name)}
                                    onChange={() => handleLocationToggle(area.name)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <span className="text-sm font-medium" style={{color: selectedLocations.includes(area.name) ? '#1E40AF' : '#374151'}}>
                                    {area.name}
                                    {formatYield(area) && <span className="ml-1 text-xs text-green-600">({formatYield(area)})</span>}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Traditional Areas */}
                        {groupedAreas.traditional.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Established Areas</h5>
                            <div className="flex flex-wrap gap-2">
                              {groupedAreas.traditional.map(area => (
                                <label key={area.name} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                                  style={{backgroundColor: selectedLocations.includes(area.name) ? '#EBF5FF' : 'white', borderColor: selectedLocations.includes(area.name) ? '#3B82F6' : '#E5E7EB'}}>
                                  <input
                                    type="checkbox"
                                    checked={selectedLocations.includes(area.name)}
                                    onChange={() => handleLocationToggle(area.name)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <span className="text-sm font-medium" style={{color: selectedLocations.includes(area.name) ? '#1E40AF' : '#374151'}}>
                                    {area.name}
                                    {formatYield(area) && <span className="ml-1 text-xs text-green-600">({formatYield(area)})</span>}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Property Types Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Property Type</label>
                <div className="flex flex-wrap gap-2">
                  {['Apartment', 'Townhouse', 'Villa', 'Land', 'Penthouse', 'Duplex', 'Hotel Apartment'].map(type => (
                    <label key={type} className="flex items-center gap-2 cursor-pointer px-3 py-2 border rounded-lg hover:bg-white transition-colors"
                      style={{backgroundColor: selectedPropertyTypes.includes(type) ? '#EBF5FF' : 'white', borderColor: selectedPropertyTypes.includes(type) ? '#3B82F6' : '#E5E7EB'}}>
                      <input
                        type="checkbox"
                        checked={selectedPropertyTypes.includes(type)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPropertyTypes([...selectedPropertyTypes, type]);
                          } else {
                            setSelectedPropertyTypes(selectedPropertyTypes.filter(t => t !== type));
                          }
                          setPage(1);
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium" style={{color: selectedPropertyTypes.includes(type) ? '#1E40AF' : '#374151'}}>{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Price Range (AED)</label>
                <div className="flex gap-3 items-center">
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => {
                      setMinPrice(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Min price"
                    className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <span className="text-gray-500">to</span>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => {
                      setMaxPrice(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Max price"
                    className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Clear All Filters */}
              {(selectedBedrooms.length > 0 || selectedPropertyTypes.length > 0 || selectedLocations.length > 0 || minPrice || maxPrice) && (
                <div className="pt-2 border-t">
                  <button
                    onClick={() => {
                      setSelectedBedrooms([]);
                      setSelectedPropertyTypes([]);
                      setSelectedLocations([]);
                      setMinPrice('');
                      setMaxPrice('');
                      setPage(1);
                    }}
                    className="text-sm text-red-600 hover:text-red-800 font-medium"
                  >
                    Clear All Property Filters
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Export Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            data-export-csv
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
          {selectedIds.length > 0 && (
            <div className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg font-medium">
              📥 Exporting {selectedIds.length} selected properties
            </div>
          )}
        </div>
      </div>

      {/* Listings Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading listings...</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="p-8 text-center text-gray-600">
            No listings found
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <button
                        onClick={() => toggleAll(allListingIds)}
                        className="flex items-center justify-center w-5 h-5 border-2 border-gray-300 rounded hover:border-blue-500 transition"
                        style={{
                          backgroundColor: selectedIds.length === allListingIds.length && allListingIds.length > 0 ? '#3b82f6' : 'white'
                        }}
                        data-select-all
                      >
                        {selectedIds.length === allListingIds.length && allListingIds.length > 0 && (
                          <Check className="w-4 h-4 text-white" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('developer')} className="flex items-center gap-1 hover:text-gray-700">
                        Developer {sortBy?.column === 'developer' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('unit_number')} className="flex items-center gap-1 hover:text-gray-700">
                        Unit # {sortBy?.column === 'unit_number' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('location')} className="flex items-center gap-1 hover:text-gray-700">
                        Location {sortBy?.column === 'location' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('property_type')} className="flex items-center gap-1 hover:text-gray-700">
                        Type {sortBy?.column === 'property_type' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('bedrooms')} className="flex items-center gap-1 hover:text-gray-700">
                        Beds {sortBy?.column === 'bedrooms' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('area_sqft')} className="flex items-center gap-1 hover:text-gray-700">
                        Area (sqft) {sortBy?.column === 'area_sqft' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button onClick={() => handleSort('price_aed')} className="flex items-center gap-1 hover:text-gray-700">
                        Price {sortBy?.column === 'price_aed' && (sortBy.direction === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedListings.map((listing, index) => {
                    const listingId = parseInt(listing.id);
                    const isSelected = selectedIds.includes(listingId);
                    const rowKey = sortBy ? `${listing.id}-${index}-${sortBy.column}-${sortBy.direction}` : listing.id;
                    return (
                    <tr key={rowKey} className={`hover:bg-gray-50 ${isSelected ? 'bg-blue-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => toggleSelection(listingId)}
                          className="flex items-center justify-center w-5 h-5 border-2 border-gray-300 rounded hover:border-blue-500 transition"
                          style={{
                            backgroundColor: isSelected ? '#3b82f6' : 'white'
                          }}
                        >
                          {isSelected && (
                            <Check className="w-4 h-4 text-white" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {listing.developer}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">
                        {listing.unit_number || listing.building_name || (
                          <span className="text-gray-700" title={`Full ID: ${listing.id}`}>
                            {listing.id.substring(listing.id.length - 8)}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {listing.location}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {listing.property_type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {listing.bedrooms}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {listing.area_sqft?.toLocaleString() || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-gray-900">{formatPrice(listing.price_aed)}</span>
                          {listing.data_quality_flag === 'UNREALISTIC_PRICE_CHECK_DEVELOPER' && (
                            <div className="flex items-center gap-1 px-2 py-1 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              <span>Price unrealistic - check with developer</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/listings/${listing.id}`)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(listing.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to{' '}
                <span className="font-medium">{Math.min(page * limit, total)}</span> of{' '}
                <span className="font-medium">{total}</span> listings
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-sm text-gray-700">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bulk Action Bar */}
      <div data-clear-selection style={{ display: 'none' }} onClick={clearSelection} />
      <BulkActionBar
        selectedCount={selectedIds.length}
        onEdit={() => setShowBulkEditModal(true)}
        onDelete={handleBulkDeleteClick}
        onClear={clearSelection}
        isLoading={bulkLoading}
      />

      {/* Bulk Edit Modal */}
      <BulkEditModal
        isOpen={showBulkEditModal}
        onClose={() => setShowBulkEditModal(false)}
        onSubmit={handleBulkEditSubmit}
        selectedCount={selectedIds.length}
        isLoading={bulkLoading}
      />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
    </div>
  );
};

export default Listings;
