import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Filter } from 'lucide-react';

export default function UnassignedProperties() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  // Filter states
  const [selectedBedrooms, setSelectedBedrooms] = useState<number[]>([]);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const { data: unassigned = [], refetch } = useQuery<any[]>({
    queryKey: ['unassigned', id, selectedBedrooms, selectedPropertyTypes, minPrice, maxPrice],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('developer_id', id || '');

      // Add filters
      if (selectedBedrooms.length > 0) {
        selectedBedrooms.forEach(bedroom => params.append('bedrooms', bedroom.toString()));
      }
      if (selectedPropertyTypes.length > 0) {
        selectedPropertyTypes.forEach(type => params.append('property_type', type));
      }
      if (minPrice) params.append('min_price', minPrice);
      if (maxPrice) params.append('max_price', maxPrice);

      const response = await fetch(`/api/v1/admin/listings/unassigned?${params.toString()}`, {
        credentials: 'include'
      });
      if (!response.ok) return [];
      return response.json();
    }
  });
  
  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects', id],
    queryFn: async () => {
      const response = await fetch(`/api/v1/admin/developers/${id}/projects`, {
        credentials: 'include'
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  const { data: developer } = useQuery({
    queryKey: ['developer', id],
    queryFn: async () => {
      const response = await fetch(`/api/v1/admin/developers/${id}`, {
        credentials: 'include'
      });
      if (!response.ok) return null;
      return response.json();
    }
  });
  
  const assignMutation = useMutation({
    mutationFn: async ({ listingId, projectId }: { listingId: string; projectId: string }) => {
      const response = await fetch(`/api/v1/admin/listings/${listingId}/assign-project?project_id=${projectId}`, {
        method: 'PUT',
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to assign');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unassigned', id] });
      refetch();
    }
  });
  
  const assignProperty = (listingId: string, projectId: string) => {
    if (!projectId) return;
    assignMutation.mutate({ listingId, projectId });
  };
  
  return (
    <div className="p-8">
      <div className="mb-6">
        <Link to={`/developers/${id}`} className="text-blue-600 hover:underline mb-2 inline-block">
          ← Back to {developer?.name || 'Developer'}
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">
          Properties Needing Project Assignment
        </h1>
        <p className="text-gray-600 mt-2">
          These properties need manual review and assignment to the correct project
        </p>
      </div>

      {/* Comprehensive Property Filters */}
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 mb-6">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 mb-3"
        >
          <Filter className="w-4 h-4" />
          {showFilters ? 'Hide' : 'Show'} Property Filters
          {(selectedBedrooms.length > 0 || selectedPropertyTypes.length > 0 || minPrice || maxPrice) && (
            <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
              {selectedBedrooms.length + selectedPropertyTypes.length + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0)} active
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
                      }}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium" style={{color: selectedBedrooms.includes(value) ? '#1E40AF' : '#374151'}}>{label}</span>
                  </label>
                ))}
              </div>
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
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min price"
                  className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max price"
                  className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Clear All Filters */}
            {(selectedBedrooms.length > 0 || selectedPropertyTypes.length > 0 || minPrice || maxPrice) && (
              <div className="pt-2 border-t">
                <button
                  onClick={() => {
                    setSelectedBedrooms([]);
                    setSelectedPropertyTypes([]);
                    setMinPrice('');
                    setMaxPrice('');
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

      {unassigned.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600 text-lg">🎉 All properties are assigned to projects!</p>
          <Link 
            to={`/developers/${id}`}
            className="mt-4 inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Developer
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {unassigned.map(property => (
            <div key={property.id} className="bg-white p-6 rounded-lg shadow border hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start gap-6">
                <div className="flex-1">
                  <h3 className="font-bold text-xl text-gray-900">{property.building_name}</h3>
                  <p className="text-gray-600 mt-1">📍 {property.location}</p>
                  <div className="flex gap-4 mt-3">
                    <p className="text-sm text-gray-700">
                      🛏️ {property.bedrooms} BR
                    </p>
                    <p className="text-sm text-gray-700">
                      💰 AED {property.price_aed?.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-700">
                      📐 {property.area_sqft} sqft
                    </p>
                  </div>
                  {property.assignment_confidence > 0 && property.assignment_confidence < 0.7 && (
                    <p className="text-xs text-yellow-600 mt-2 bg-yellow-50 inline-block px-2 py-1 rounded">
                      ⚠️ AI confidence: {(property.assignment_confidence * 100).toFixed(0)}% (needs review)
                    </p>
                  )}
                  {!property.project_id && (
                    <p className="text-xs text-gray-500 mt-2 bg-gray-50 inline-block px-2 py-1 rounded">
                      No project assignment suggested
                    </p>
                  )}
                  {property.data_quality_flag === 'UNREALISTIC_PRICE_CHECK_DEVELOPER' && (
                    <div className="flex items-center gap-1 px-2 py-1 bg-red-50 border border-red-200 rounded text-xs text-red-700 mt-2 inline-block">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <span>Price unrealistic - check with developer</span>
                    </div>
                  )}
                </div>
                
                <div className="w-80">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Assign to Project:
                  </label>
                  <select
                    onChange={(e) => assignProperty(property.id, e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    defaultValue=""
                  >
                    <option value="">Select project...</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} - {p.location}
                      </option>
                    ))}
                  </select>
                  {property.project_id && (
                    <p className="text-xs text-gray-500 mt-2">
                      Current: Project #{property.project_id}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
