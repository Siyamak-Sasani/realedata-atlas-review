import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getToken } from '../utils/auth';

interface Property {
  id: string | number;
  unit_code?: string;
  serial_number?: string;
  bedrooms: number;
  bathrooms: number;
  asking_price?: number;
  price_aed?: number;
  total_area?: number;
  net_area?: number;
  area_sqft?: number;
  balcony_area?: number;
  floor?: number;
  unit_type?: string;
  property_type?: string;
  view?: string;
  furnishing?: string;
  parking_spaces?: number;
  availability_status?: string;
  handover_date?: string;
  payment_plan?: string;
  developer_id?: number;
  project_id?: number;
  building_id?: number;
  developer?: string;
  developer_name?: string;
  project_name?: string;
  building_name?: string;
  location?: string;
  // DLD Fields
  dld_enriched?: boolean;
  dld_verified?: boolean;
  dld_building_id?: string;
  dld_enriched_at?: string;
  dld_market_valuation?: string;
  dld_comparable_sales?: string;
  dld_rental_market?: string;
  dld_data_quality?: number;
  dld_last_transaction_date?: string;
  dld_last_transaction_price?: number;
}

export default function PropertyDetail() {
  const { id, propertyId } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPropertyDetails();
  }, [id, propertyId]);

  const fetchPropertyDetails = async () => {
    try {
      const token = getToken();
      const listingId = id || propertyId;

      console.log('Fetching property details for ID:', listingId);

      // Fetch from admin listings endpoint (supports DLD data)
      const response = await fetch(`http://localhost:8000/api/v1/admin/listings/${listingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`Failed to fetch property: ${response.status}`);
      }

      const data = await response.json();
      console.log('Property data received:', data);
      setProperty(data);
    } catch (error) {
      console.error('Error fetching property:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    if (price >= 1000000) {
      return `AED ${(price / 1000000).toFixed(2)}M`;
    }
    return `AED ${price.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Property Not Found</h2>
          <p className="text-gray-600 mb-4">The property you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/admin')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        </div>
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
            <button onClick={() => navigate('/listings')} className="hover:text-gray-700">Listings</button>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">{property.unit_code || property.property_type || 'Property'}</span>
          </div>

          {/* Title */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{property.unit_code || property.property_type || 'Property'}</h1>
              <p className="text-gray-600 mt-1">
                {property.project_name} {property.building_name && `• ${property.building_name}`}
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-blue-600">{formatPrice(property.asking_price || property.price_aed || 0)}</div>
              <div className="text-sm text-gray-500 mt-1">
                {((property.asking_price || property.price_aed) && (property.net_area || property.area_sqft)) ?
                  `${((property.asking_price || property.price_aed || 0) / (property.net_area || property.area_sqft || 1)).toFixed(0)} AED/sqft` :
                  'Price per sqft N/A'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Key Details Card */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Property Details</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-gray-500">Bedrooms</div>
                  <div className="text-lg font-semibold">{property.bedrooms} BR</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Bathrooms</div>
                  <div className="text-lg font-semibold">{property.bathrooms}</div>
                </div>
                {property.total_area && (
                  <div>
                    <div className="text-sm text-gray-500">Total Area</div>
                    <div className="text-lg font-semibold">{property.total_area?.toFixed(0)} sqft</div>
                  </div>
                )}
                {property.net_area && (
                  <div>
                    <div className="text-sm text-gray-500">Net Area</div>
                    <div className="text-lg font-semibold">{property.net_area?.toFixed(0)} sqft</div>
                  </div>
                )}
                {property.area_sqft && !property.total_area && (
                  <div>
                    <div className="text-sm text-gray-500">Area</div>
                    <div className="text-lg font-semibold">{property.area_sqft?.toFixed(0)} sqft</div>
                  </div>
                )}
                {property.balcony_area && (
                  <div>
                    <div className="text-sm text-gray-500">Balcony</div>
                    <div className="text-lg font-semibold">{property.balcony_area.toFixed(0)} sqft</div>
                  </div>
                )}
                {property.floor !== null && property.floor !== undefined && (
                  <div>
                    <div className="text-sm text-gray-500">Floor</div>
                    <div className="text-lg font-semibold">{property.floor}</div>
                  </div>
                )}
                {property.parking_spaces !== null && property.parking_spaces !== undefined && (
                  <div>
                    <div className="text-sm text-gray-500">Parking</div>
                    <div className="text-lg font-semibold">{property.parking_spaces} spaces</div>
                  </div>
                )}
                {property.view && (
                  <div>
                    <div className="text-sm text-gray-500">View</div>
                    <div className="text-lg font-semibold">{property.view}</div>
                  </div>
                )}
                {property.furnishing && (
                  <div>
                    <div className="text-sm text-gray-500">Furnishing</div>
                    <div className="text-lg font-semibold">{property.furnishing}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Additional Information</h2>
              <div className="space-y-3">
                {property.unit_type && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Unit Type:</span>
                    <span className="font-medium">{property.unit_type}</span>
                  </div>
                )}
                {property.property_type && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Property Type:</span>
                    <span className="font-medium">{property.property_type}</span>
                  </div>
                )}
                {property.availability_status && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium ${property.availability_status === 'Available' ? 'text-green-600' : 'text-gray-600'}`}>
                      {property.availability_status}
                    </span>
                  </div>
                )}
                {property.handover_date && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Handover Date:</span>
                    <span className="font-medium">{property.handover_date}</span>
                  </div>
                )}
                {property.payment_plan && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Plan:</span>
                    <span className="font-medium">{property.payment_plan}</span>
                  </div>
                )}
                {property.serial_number && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Serial Number:</span>
                    <span className="font-medium">{property.serial_number}</span>
                  </div>
                )}
              </div>
            </div>

            {/* DLD Information Card */}
            {property.dld_enriched && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow p-6 border-2 border-blue-200">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">🏛️</span>
                  <h2 className="text-xl font-bold text-gray-900">DLD (Dubai Land Department) Data</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-white rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {property.dld_verified ? (
                        <span className="text-green-600 text-xl">✓</span>
                      ) : (
                        <span className="text-gray-400 text-xl">⊙</span>
                      )}
                      <span className="font-semibold text-gray-700">DLD Verified</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {property.dld_verified ? 'Official DLD data verified' : 'Enriched but not verified'}
                    </div>
                  </div>

                  {property.dld_building_id && (
                    <div className="bg-white rounded-lg p-4">
                      <div className="font-semibold text-gray-700 mb-1">Building ID</div>
                      <div className="text-lg font-mono text-blue-600">{property.dld_building_id}</div>
                    </div>
                  )}

                  {property.dld_enriched_at && (
                    <div className="bg-white rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-gray-600">📅</span>
                        <span className="font-semibold text-gray-700">Enriched On</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {new Date(property.dld_enriched_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  )}

                  {property.dld_data_quality !== undefined && property.dld_data_quality > 0 && (
                    <div className="bg-white rounded-lg p-4">
                      <div className="font-semibold text-gray-700 mb-2">Data Quality</div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{ width: `${property.dld_data_quality}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-semibold">{property.dld_data_quality}%</span>
                      </div>
                    </div>
                  )}

                  {property.dld_last_transaction_date && (
                    <div className="bg-white rounded-lg p-4">
                      <div className="font-semibold text-gray-700 mb-1">Last Transaction</div>
                      <div className="text-sm text-gray-600">
                        {new Date(property.dld_last_transaction_date).toLocaleDateString('en-US')}
                      </div>
                      {property.dld_last_transaction_price && (
                        <div className="text-sm font-semibold text-green-600 mt-1">
                          {formatPrice(property.dld_last_transaction_price)}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* DLD Market Data */}
                {!property.dld_market_valuation && !property.dld_comparable_sales && !property.dld_rental_market && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                    <strong>📊 Note:</strong> Market valuation, comparable sales, and rental market data are not yet available for this property.
                    This is likely due to API rate limiting. The enrichment job will continue fetching this data as rate limits reset.
                  </div>
                )}

                {(property.dld_market_valuation || property.dld_comparable_sales || property.dld_rental_market) && (
                  <div className="grid grid-cols-1 gap-4">
                    {property.dld_market_valuation && (
                      <div className="bg-white rounded-lg p-4">
                        <h3 className="font-semibold text-gray-700 mb-2">💰 Market Valuation</h3>
                        <pre className="text-xs text-gray-600 whitespace-pre-wrap overflow-auto max-h-48 bg-gray-50 p-2 rounded">
                          {JSON.stringify(JSON.parse(property.dld_market_valuation), null, 2)}
                        </pre>
                      </div>
                    )}

                    {property.dld_comparable_sales && (
                      <div className="bg-white rounded-lg p-4">
                        <h3 className="font-semibold text-gray-700 mb-2">📊 Comparable Sales</h3>
                        <pre className="text-xs text-gray-600 whitespace-pre-wrap overflow-auto max-h-48 bg-gray-50 p-2 rounded">
                          {JSON.stringify(JSON.parse(property.dld_comparable_sales), null, 2)}
                        </pre>
                      </div>
                    )}

                    {property.dld_rental_market && (
                      <div className="bg-white rounded-lg p-4">
                        <h3 className="font-semibold text-gray-700 mb-2">🏘️ Rental Market</h3>
                        <pre className="text-xs text-gray-600 whitespace-pre-wrap overflow-auto max-h-48 bg-gray-50 p-2 rounded">
                          {JSON.stringify(JSON.parse(property.dld_rental_market), null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Location Card */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Location</h3>
              <div className="space-y-2">
                <div>
                  <div className="text-sm text-gray-500">Developer</div>
                  <div className="font-medium">{property.developer_name || property.developer || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Project</div>
                  <div className="font-medium">{property.project_name || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Building</div>
                  <div className="font-medium">{property.building_name || 'N/A'}</div>
                </div>
                {property.location && (
                  <div>
                    <div className="text-sm text-gray-500">Area</div>
                    <div className="font-medium">{property.location}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => navigate(`/developers/${property.developer_id}/projects/${property.project_id}/buildings/${property.building_id}`)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  View All Units in Building
                </button>
                <button
                  onClick={() => navigate(`/developers/${property.developer_id}/projects/${property.project_id}/buildings`)}
                  className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  View Project
                </button>
                <button
                  onClick={() => navigate(`/developers/${property.developer_id}`)}
                  className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  View Developer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

