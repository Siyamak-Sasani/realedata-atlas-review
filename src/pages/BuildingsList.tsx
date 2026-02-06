import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { getToken } from '../utils/auth';

interface Building {
  id: number;
  building_name: string;
  building_type: string;
  tower_code: string;
  total_floors: number;
  units_per_floor: number;
  completion_date: string;
  handover_status: string;
  unit_count: number;
  available_units: number;
  min_price: number;
  max_price: number;
  avg_price: number;
  avg_area: number;
}

interface Project {
  id: number;
  name: string;
  location: string;
}

export default function BuildingsList() {
  const { developerId, projectId } = useParams();
  const navigate = useNavigate();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [filteredBuildings, setFilteredBuildings] = useState<Building[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProjectAndBuildings();
  }, [projectId]);

  useEffect(() => {
    // Filter buildings based on search query
    if (searchQuery.trim() === '') {
      setFilteredBuildings(buildings);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = buildings.filter(building =>
        building.building_name.toLowerCase().includes(query) ||
        (building.tower_code && building.tower_code.toLowerCase().includes(query)) ||
        (building.building_type && building.building_type.toLowerCase().includes(query))
      );
      setFilteredBuildings(filtered);
    }
  }, [searchQuery, buildings]);

  const loadProjectAndBuildings = async () => {
    try {
      setLoading(true);
      const token = getToken();

      // Load project details
      const projectRes = await fetch(`/api/v1/admin/projects/${projectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (projectRes.ok) {
        const projectData = await fetch(`/api/v1/admin/projects/${projectId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const projData = await projectData.json();
        setProject(projData);
      }

      // Load buildings
      const buildingsRes = await fetch(`/api/v1/admin/projects/${projectId}/buildings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('Buildings API response status:', buildingsRes.status);
      
      if (buildingsRes.ok) {
        const data = await buildingsRes.json();
        console.log('Buildings data received:', data);
        console.log('Number of buildings:', data.buildings?.length || 0);
        setBuildings(data.buildings || []);
        setFilteredBuildings(data.buildings || []);
      } else {
        console.error('Buildings API failed:', buildingsRes.status, await buildingsRes.text());
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuildingClick = (buildingId: number) => {
    navigate(`/developers/${developerId}/projects/${projectId}/buildings/${buildingId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-gray-500 mb-4">
            <button onClick={() => navigate('/')} className="hover:text-gray-700">Admin</button>
            <span className="mx-2">/</span>
            <button onClick={() => navigate('/developers')} className="hover:text-gray-700">Developers</button>
            <span className="mx-2">/</span>
            <button onClick={() => navigate(`/developers/${developerId}`)} className="hover:text-gray-700">Developer</button>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">{project?.name || 'Project'}</span>
          </div>

          {/* Title */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{project?.name}</h1>
              <p className="text-gray-600 mt-1">{project?.location}</p>
            </div>
            <button
              onClick={() => navigate(`/developers/${developerId}`)}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              ← Back to Projects
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search buildings by name, tower code, or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
            <div className="text-3xl mb-2">🏢</div>
            <div className="text-2xl font-bold text-blue-900">{buildings.length}</div>
            <div className="text-sm text-blue-700 font-medium">Total Buildings/Towers</div>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
            <div className="text-3xl mb-2">🏠</div>
            <div className="text-2xl font-bold text-green-900">
              {buildings.reduce((sum, b) => sum + (b.unit_count || 0), 0)}
            </div>
            <div className="text-sm text-green-700 font-medium">Total Units</div>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200">
            <div className="text-3xl mb-2">✅</div>
            <div className="text-2xl font-bold text-orange-900">
              {buildings.reduce((sum, b) => sum + (b.available_units || 0), 0)}
            </div>
            <div className="text-sm text-orange-700 font-medium">Available Units</div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
            <div className="text-3xl mb-2">💰</div>
            <div className="text-2xl font-bold text-purple-900">
              {buildings.length > 0 
                ? `${(buildings.reduce((sum, b) => sum + (b.avg_price || 0), 0) / buildings.length / 1000000).toFixed(2)}M`
                : 'N/A'
              }
            </div>
            <div className="text-sm text-purple-700 font-medium">Avg Price (AED)</div>
          </div>
        </div>

        {/* Buildings Grid */}
        {filteredBuildings.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {searchQuery ? 'No buildings found' : 'No Buildings Available'}
            </h3>
            <p className="text-gray-500">
              {searchQuery ? 'Try a different search term' : 'This project doesn\'t have any buildings yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBuildings.map((building) => (
              <div
                key={building.id}
                onClick={() => handleBuildingClick(building.id)}
                className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-2xl hover:border-blue-400 transition-all cursor-pointer group"
              >
                {/* Building Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-3xl">🏢</span>
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {building.building_name}
                      </h3>
                    </div>
                    {building.building_type && (
                      <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                        {building.building_type}
                      </span>
                    )}
                  </div>
                  {building.tower_code && (
                    <div className="bg-gray-100 px-3 py-1 rounded-lg">
                      <span className="text-xs text-gray-600 font-mono">{building.tower_code}</span>
                    </div>
                  )}
                </div>

                {/* Building Stats */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xl font-bold text-gray-900">{building.unit_count || 0}</div>
                    <div className="text-xs text-gray-600">Total Units</div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="text-xl font-bold text-green-700">{building.available_units || 0}</div>
                    <div className="text-xs text-gray-600">Available</div>
                  </div>
                </div>

                {/* Price Range */}
                {building.min_price && building.max_price && (
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-lg mb-4">
                    <div className="text-xs text-gray-600 mb-1">Price Range</div>
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold text-gray-900">
                          {(building.min_price / 1000000).toFixed(2)}M
                        </span>
                        <span className="text-gray-500 ml-1">AED</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div>
                        <span className="font-semibold text-gray-900">
                          {(building.max_price / 1000000).toFixed(2)}M
                        </span>
                        <span className="text-gray-500 ml-1">AED</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional Details */}
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                  {building.total_floors && (
                    <div>
                      <span className="font-medium">Floors:</span>
                      <span className="ml-1">{building.total_floors}</span>
                    </div>
                  )}
                  {building.avg_area && (
                    <div>
                      <span className="font-medium">Avg Area:</span>
                      <span className="ml-1">{building.avg_area.toFixed(0)} sqft</span>
                    </div>
                  )}
                </div>

                {/* Click to View */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="text-center text-sm text-blue-600 group-hover:text-blue-700 font-medium">
                    Click to view units →
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

