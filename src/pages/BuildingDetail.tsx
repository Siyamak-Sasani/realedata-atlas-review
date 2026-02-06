import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search, MapPin, Video, Plane } from 'lucide-react';
import LocationInsightsModal from '../components/LocationInsightsModal';
import { VideoDiscoveryModal } from '../components/VideoDiscoveryModal';
import { TravelPlannerModal } from '../components/TravelPlannerModal';
import { getToken } from '../utils/auth';

interface Unit {
  id: number;
  unit_code: string;
  floor: number;
  bedrooms: number;
  bathrooms: number;
  net_area: number;
  balcony_area: number;
  total_area: number;
  asking_price: number;
  price_per_sqft: number;
  view: string;
  status: string;
  availability_status: string;
  unit_type: string;
  building_name: string;
  project_name: string;
  developer: string;
}

interface Building {
  id: number;
  building_name: string;
  building_type: string;
  tower_code: string;
  total_floors: number;
}

interface Project {
  id: number;
  name: string;
}

export default function BuildingDetail() {
  const { developerId, projectId, buildingId } = useParams();
  const navigate = useNavigate();
  const [units, setUnits] = useState<Unit[]>([]);
  const [filteredUnits, setFilteredUnits] = useState<Unit[]>([]);
  const [building, setBuilding] = useState<Building | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Unit | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showTravelModal, setShowTravelModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [buildingId]);

  useEffect(() => {
    // Filter units based on search query
    if (searchQuery.trim() === '') {
      setFilteredUnits(units);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = units.filter(unit =>
        unit.unit_code.toLowerCase().includes(query) ||
        (unit.floor && unit.floor.toString().includes(query)) ||
        (unit.bedrooms && unit.bedrooms.toString().includes(query)) ||
        (unit.view && unit.view.toLowerCase().includes(query)) ||
        (unit.unit_type && unit.unit_type.toLowerCase().includes(query))
      );
      setFilteredUnits(filtered);
    }
  }, [searchQuery, units]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = getToken();

      // Load project
      const projectRes = await fetch(`/api/v1/admin/projects/${projectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (projectRes.ok) {
        const projectData = await projectRes.json();
        setProject(projectData);
      }

      // Load all units for the project
      const unitsRes = await fetch(`/api/v1/admin/projects/${projectId}/units`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (unitsRes.ok) {
        const data = await unitsRes.json();
        // Filter units by building_id
        const buildingUnits = (data.units || []).filter((u: Unit) => {
          // Check if the unit belongs to this building
          // We need to fetch building info to get building name
          return true; // We'll filter after getting building info
        });
        
        // Get building info from first unit
        if (buildingUnits.length > 0) {
          const firstUnit = buildingUnits[0];
          setBuilding({
            id: parseInt(buildingId || '0'),
            building_name: firstUnit.building_name,
            building_type: '',
            tower_code: '',
            total_floors: 0
          });
          
          // Filter units by building name
          const filtered = (data.units || []).filter((u: Unit) => 
            u.building_name === firstUnit.building_name
          );
          setUnits(filtered);
          setFilteredUnits(filtered);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    if (price >= 1000000) {
      return `${(price / 1000000).toFixed(2)}M AED`;
    }
    return `${price.toLocaleString()} AED`;
  };

  const handleViewLocation = (unit: Unit) => {
    setSelectedProperty(unit);
    setShowLocationModal(true);
  };

  const handleViewVideos = (unit: Unit) => {
    setSelectedProperty(unit);
    setShowVideoModal(true);
  };

  const handlePlanTravel = (unit: Unit) => {
    setSelectedProperty(unit);
    setShowTravelModal(true);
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
            <button onClick={() => navigate(`/developers/${developerId}/projects/${projectId}/buildings`)} className="hover:text-gray-700">{project?.name}</button>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">{building?.building_name || 'Building'}</span>
          </div>

          {/* Title */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{building?.building_name}</h1>
              <p className="text-gray-600 mt-1">{project?.name} • {units.length} Units</p>
            </div>
            <button
              onClick={() => navigate(`/developers/${developerId}/projects/${projectId}/buildings`)}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              ← Back to Buildings
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search units by code, floor, bedrooms, view..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredUnits.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {searchQuery ? 'No units found' : 'No Units Available'}
            </h3>
            <p className="text-gray-500">
              {searchQuery ? 'Try a different search term' : 'This building doesn\'t have any units yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUnits.map((unit) => (
              <div
                key={unit.id}
                onClick={() => navigate(`/admin/properties/${unit.id}`)}
                className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-xl hover:border-blue-400 transition-all cursor-pointer"
              >
                {/* Unit Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{unit.unit_code}</h3>
                    <p className="text-sm text-gray-600">Floor {unit.floor || 'N/A'}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    unit.availability_status === 'Available' || unit.status === 'Available'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {unit.availability_status || unit.status || 'Available'}
                  </span>
                </div>

                {/* Unit Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">🛏️ Bedrooms:</span>
                    <span className="font-semibold text-gray-900">{unit.bedrooms || 0}</span>
                  </div>
                  {unit.bathrooms && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">🚿 Bathrooms:</span>
                      <span className="font-semibold text-gray-900">{unit.bathrooms}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">📐 Area:</span>
                    <span className="font-semibold text-gray-900">{unit.net_area || unit.total_area || 'N/A'} sqft</span>
                  </div>
                  {unit.view && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">👁️ View:</span>
                      <span className="font-semibold text-gray-900">{unit.view}</span>
                    </div>
                  )}
                </div>

                {/* Price */}
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg mb-4">
                  <div className="text-xs text-gray-600 mb-1">Price</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {formatPrice(unit.asking_price)}
                  </div>
                  {unit.price_per_sqft && (
                    <div className="text-xs text-gray-600 mt-1">
                      {unit.price_per_sqft.toLocaleString()} AED/sqft
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleViewLocation(unit); }}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm"
                  >
                    <MapPin className="h-4 w-4" />
                    <span>Location</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleViewVideos(unit); }}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 text-sm"
                  >
                    <Video className="h-4 w-4" />
                    <span>Videos</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handlePlanTravel(unit); }}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm"
                  >
                    <Plane className="h-4 w-4" />
                    <span>Travel</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {selectedProperty && (
        <>
          <LocationInsightsModal
            isOpen={showLocationModal}
            onClose={() => setShowLocationModal(false)}
            propertyId={selectedProperty.id.toString()}
            location={`${selectedProperty.building_name}, ${selectedProperty.project_name}`}
            buildingName={selectedProperty.building_name}
          />
          <VideoDiscoveryModal
            isOpen={showVideoModal}
            onClose={() => setShowVideoModal(false)}
            context={{
              type: 'property',
              property_id: selectedProperty.id.toString(),
              location: `${selectedProperty.building_name}, ${selectedProperty.project_name}`
            }}
            title={`Videos for ${selectedProperty.building_name}`}
          />
          <TravelPlannerModal
            isOpen={showTravelModal}
            onClose={() => setShowTravelModal(false)}
            propertyId={selectedProperty.id.toString()}
            propertyName={`${selectedProperty.unit_code} - ${selectedProperty.building_name}`}
            location={selectedProperty.project_name}
          />
        </>
      )}
    </div>
  );
}

