import { useState, useEffect } from 'react';
import { X, MapPin, Train, ShoppingBag, Home, TrendingUp, Loader2, RefreshCw } from 'lucide-react';
import { locationApi } from '../services/locationApi';

interface LocationData {
  transport_accessibility: {
    nearest_metro_station: string;
    metro_distance_meters: number;
    metro_walk_minutes: number;
    bus_stops_within_500m: number;
    highway_access: string;
    score_out_of_5: number;
  };
  essential_amenities: {
    supermarkets_1km: Array<{ name: string; distance_m: number }>;
    schools_2km: Array<{ name: string; type: string; distance_m: number }>;
    hospitals_2km: Array<{ name: string; distance_m: number }>;
    parks_1km: Array<{ name: string; distance_m: number }>;
    score_out_of_5: number;
  };
  neighborhood_quality: {
    safety_rating: string;
    development_stage: string;
    property_value_trend: string;
    expat_friendly: boolean;
    family_oriented: boolean;
    score_out_of_5: number;
  };
  growth_potential: {
    upcoming_infrastructure: string[];
    new_developments_nearby: string[];
    appreciation_forecast: string;
    investment_outlook: string;
    score_out_of_5: number;
  };
  total_location_score: number;
  confidence_percentage: number;
  key_highlights: string[];
  potential_concerns?: string[];
}

interface LocationInsightsModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  location: string;
  buildingName: string;
  latitude?: number;
  longitude?: number;
}

export default function LocationInsightsModal({ 
  isOpen, 
  onClose, 
  propertyId, 
  location, 
  buildingName,
  latitude,
  longitude
}: LocationInsightsModalProps) {
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'cache' | 'ai' | null>(null);

  useEffect(() => {
    if (isOpen && propertyId) {
      loadLocationData();
    }
  }, [isOpen, propertyId]);

  const loadLocationData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await locationApi.analyzeProperty(propertyId);
      setLocationData(result.data);
      setSource(result.source);
    } catch (err: any) {
      console.error('Error loading location data:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setError('Session expired. Please log in again.');
      } else {
        setError(err.response?.data?.detail || 'Failed to load location insights. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForceRefresh = async () => {
    try {
      setAnalyzing(true);
      setError(null);
      
      const result = await locationApi.analyzeProperty(propertyId, true);
      setLocationData(result.data);
      setSource(result.source);
    } catch (err: any) {
      console.error('Error refreshing location data:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setError('Session expired. Please log in again.');
      } else {
        setError(err.response?.data?.detail || 'Failed to refresh. Please try again.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  if (!isOpen) return null;

  const getScoreColor = (score: number) => {
    if (score >= 4.5) return 'text-green-600 bg-green-50';
    if (score >= 3.5) return 'text-blue-600 bg-blue-50';
    if (score >= 2.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getTotalScoreColor = (score: number) => {
    if (score >= 17) return 'bg-green-500';
    if (score >= 14) return 'bg-blue-500';
    if (score >= 10) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">📍 Location Intelligence</h2>
              <p className="text-blue-100">{buildingName}</p>
              <p className="text-blue-200 text-sm">{location}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-blue-500 rounded-lg p-2 transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)] p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="animate-spin text-blue-600 mb-4" size={48} />
              <p className="text-gray-600">Analyzing location with Claude AI...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <p className="text-red-800 mb-4">{error}</p>
              <button
                onClick={loadLocationData}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          ) : locationData ? (
            <>
              {/* Score Header */}
              <div className="mb-6 flex items-center justify-between bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-lg">
                <div>
                  <div className="flex items-center gap-3">
                    <div className={`${getTotalScoreColor(locationData.total_location_score)} text-white rounded-full w-16 h-16 flex items-center justify-center text-xl font-bold`}>
                      {locationData.total_location_score}
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-800">{locationData.total_location_score}/20</p>
                      <p className="text-sm text-gray-600">Location Score</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Confidence</p>
                  <p className="text-xl font-bold text-gray-800">{locationData.confidence_percentage}%</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-1 rounded-full ${source === 'cache' ? 'bg-gray-200 text-gray-700' : 'bg-green-200 text-green-700'}`}>
                      {source === 'cache' ? '💾 Cached' : '✨ Fresh'}
                    </span>
                    {source === 'cache' && (
                      <button
                        onClick={handleForceRefresh}
                        disabled={analyzing}
                        className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 disabled:opacity-50 flex items-center gap-1"
                      >
                        <RefreshCw size={12} className={analyzing ? 'animate-spin' : ''} />
                        Refresh
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Key Highlights */}
              {locationData.key_highlights && locationData.key_highlights.length > 0 && (
                <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2">✨ Key Highlights</h3>
                  <ul className="space-y-1">
                    {locationData.key_highlights.map((highlight, idx) => (
                      <li key={idx} className="text-sm text-green-700">• {highlight}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Scores Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Transport */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Train className="text-blue-600" size={20} />
                      <h3 className="font-semibold">Transport</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(locationData.transport_accessibility.score_out_of_5)}`}>
                      {locationData.transport_accessibility.score_out_of_5}/5
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><strong>Metro:</strong> {locationData.transport_accessibility.nearest_metro_station}</p>
                    <p className="text-gray-600">
                      {locationData.transport_accessibility.metro_distance_meters}m away • {locationData.transport_accessibility.metro_walk_minutes} min walk
                    </p>
                    <p className="text-gray-600">
                      {locationData.transport_accessibility.bus_stops_within_500m} bus stops nearby
                    </p>
                  </div>
                </div>

                {/* Amenities */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="text-purple-600" size={20} />
                      <h3 className="font-semibold">Amenities</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(locationData.essential_amenities.score_out_of_5)}`}>
                      {locationData.essential_amenities.score_out_of_5}/5
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="font-medium">{locationData.essential_amenities.supermarkets_1km.length}</p>
                      <p className="text-gray-600">Supermarkets</p>
                    </div>
                    <div>
                      <p className="font-medium">{locationData.essential_amenities.schools_2km.length}</p>
                      <p className="text-gray-600">Schools</p>
                    </div>
                    <div>
                      <p className="font-medium">{locationData.essential_amenities.hospitals_2km.length}</p>
                      <p className="text-gray-600">Hospitals</p>
                    </div>
                    <div>
                      <p className="font-medium">{locationData.essential_amenities.parks_1km.length}</p>
                      <p className="text-gray-600">Parks</p>
                    </div>
                  </div>
                </div>

                {/* Neighborhood */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Home className="text-green-600" size={20} />
                      <h3 className="font-semibold">Neighborhood</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(locationData.neighborhood_quality.score_out_of_5)}`}>
                      {locationData.neighborhood_quality.score_out_of_5}/5
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><strong>Safety:</strong> <span className="capitalize">{locationData.neighborhood_quality.safety_rating}</span></p>
                    <p><strong>Development:</strong> <span className="capitalize">{locationData.neighborhood_quality.development_stage}</span></p>
                    <p><strong>Trend:</strong> <span className="capitalize">{locationData.neighborhood_quality.property_value_trend}</span></p>
                    <div className="flex gap-2 mt-2">
                      {locationData.neighborhood_quality.family_oriented && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">Family-Friendly</span>
                      )}
                      {locationData.neighborhood_quality.expat_friendly && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs">Expat-Friendly</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Growth */}
                <div className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="text-orange-600" size={20} />
                      <h3 className="font-semibold">Growth Potential</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(locationData.growth_potential.score_out_of_5)}`}>
                      {locationData.growth_potential.score_out_of_5}/5
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><strong>Forecast:</strong> <span className="capitalize">{locationData.growth_potential.appreciation_forecast}</span></p>
                    <p><strong>Investment:</strong> <span className="capitalize">{locationData.growth_potential.investment_outlook}</span></p>
                    {locationData.growth_potential.upcoming_infrastructure.length > 0 && (
                      <div className="mt-2">
                        <p className="font-medium text-gray-700">Upcoming Projects:</p>
                        <ul className="text-gray-600 text-xs mt-1">
                          {locationData.growth_potential.upcoming_infrastructure.slice(0, 2).map((project, idx) => (
                            <li key={idx}>• {project}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Location Reference */}
              <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="text-blue-600" size={20} />
                  <h3 className="font-semibold text-gray-800">Project Location</h3>
                </div>
                <p className="text-sm text-gray-600 mb-2">{buildingName}, {location}</p>
                <p className="text-xs text-blue-600">
                  📍 View interactive map on the project page
                </p>
              </div>

              {/* Potential Concerns */}
              {locationData.potential_concerns && locationData.potential_concerns.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Considerations</h3>
                  <ul className="space-y-1">
                    {locationData.potential_concerns.map((concern, idx) => (
                      <li key={idx} className="text-sm text-yellow-700">• {concern}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Powered by Claude AI */}
              <div className="mt-6 pt-4 border-t text-center">
                <p className="text-xs text-gray-500">
                  Powered by Claude AI (Anthropic) + Google Maps
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
