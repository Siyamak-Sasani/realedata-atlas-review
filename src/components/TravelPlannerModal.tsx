import React, { useState } from 'react';
import { X, Plane, Hotel, Calendar, MapPin, DollarSign, Clock, Users, Loader2 } from 'lucide-react';
import { getToken } from '../utils/auth';

interface TravelPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyName: string;
  location: string;
}

interface HotelOffer {
  id: string;
  name: string;
  rating?: string;
  price: {
    total: string;
    currency: string;
  };
  distance_km?: number;
  description: string;
  address: any;
}

interface FlightOffer {
  id: string;
  price: {
    total: string;
    currency: string;
  };
  airline: string;
  flight_number: string;
  departure: {
    time: string;
    airport: string;
  };
  arrival: {
    time: string;
    airport: string;
  };
  duration: string;
  stops: number;
}

export const TravelPlannerModal: React.FC<TravelPlannerModalProps> = ({
  isOpen,
  onClose,
  propertyId,
  propertyName,
  location
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hotels, setHotels] = useState<HotelOffer[]>([]);
  const [flights, setFlights] = useState<FlightOffer[]>([]);
  const [tripDates, setTripDates] = useState<any>(null);
  
  // Form inputs
  const [originCity, setOriginCity] = useState('LON');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [adults, setAdults] = useState(1);

  React.useEffect(() => {
    if (isOpen) {
      // Set default dates (2 weeks from now)
      const checkIn = new Date();
      checkIn.setDate(checkIn.getDate() + 14);
      const checkOut = new Date(checkIn);
      checkOut.setDate(checkOut.getDate() + 3);
      
      setCheckInDate(checkIn.toISOString().split('T')[0]);
      setCheckOutDate(checkOut.toISOString().split('T')[0]);
    }
  }, [isOpen]);

  const searchTravel = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = getToken();
      const response = await fetch('/api/v1/admin/travel-planner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          property_id: propertyId,
          origin_city: originCity,
          check_in_date: checkInDate,
          check_out_date: checkOutDate,
          adults: adults
        })
      });

      if (!response.ok) {
        throw new Error('Failed to search travel options');
      }

      const data = await response.json();
      setHotels(data.hotels || []);
      setFlights(data.flights || []);
      setTripDates(data.trip_dates || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search travel');
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (duration: string) => {
    const match = duration.match(/PT(\d+H)?(\d+M)?/);
    if (!match) return duration;
    
    const hours = match[1] ? match[1].replace('H', 'h ') : '';
    const minutes = match[2] ? match[2].replace('M', 'm') : '';
    return `${hours}${minutes}`;
  };

  const formatDateTime = (datetime: string) => {
    const date = new Date(datetime);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Plane size={28} />
            <div>
              <h2 className="text-2xl font-bold">Travel Planner</h2>
              <p className="text-blue-100 text-sm">Plan your property viewing trip</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-blue-800 p-2 rounded-lg transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Property Info */}
          <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-2">📍 Property Details</h3>
            <p className="text-sm"><strong>Building:</strong> {propertyName}</p>
            <p className="text-sm"><strong>Location:</strong> {location}, Dubai, UAE</p>
          </div>

          {/* Search Form */}
          <div className="mb-6 bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-4">🔍 Search Travel Options</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Origin City</label>
                <input
                  type="text"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  placeholder="e.g., LON, NYC, SYD"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Airport code</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-in Date</label>
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-out Date</label>
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Adults</label>
                <input
                  type="number"
                  value={adults}
                  onChange={(e) => setAdults(parseInt(e.target.value))}
                  min="1"
                  max="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              onClick={searchTravel}
              disabled={loading}
              className="mt-4 w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Searching...
                </>
              ) : (
                <>
                  <Plane size={20} />
                  Search Flights & Hotels
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              <p className="font-semibold">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Results */}
          {!loading && (hotels.length > 0 || flights.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Flights */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Plane size={20} className="text-blue-600" />
                  Flights to Dubai ({flights.length})
                </h3>
                <div className="space-y-3">
                  {flights.map((flight) => (
                    <div key={flight.id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold text-gray-800">{flight.airline} {flight.flight_number}</p>
                          <p className="text-sm text-gray-600">{flight.stops === 0 ? 'Direct' : `${flight.stops} stop(s)`}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-blue-600">AED {flight.price.total}</p>
                          <p className="text-xs text-gray-500">per person</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium">{flight.departure.airport}</p>
                          <p className="text-gray-600">{formatDateTime(flight.departure.time)}</p>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500">
                          <Clock size={14} />
                          {formatDuration(flight.duration)}
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{flight.arrival.airport}</p>
                          <p className="text-gray-600">{formatDateTime(flight.arrival.time)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hotels */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Hotel size={20} className="text-purple-600" />
                  Hotels Near Property ({hotels.length})
                </h3>
                <div className="space-y-3">
                  {hotels.map((hotel) => (
                    <div key={hotel.id} className="border border-gray-200 rounded-lg p-4 hover:border-purple-300 hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800">{hotel.name}</p>
                          {hotel.rating && (
                            <p className="text-sm text-gray-600">⭐ {hotel.rating} stars</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-purple-600">AED {hotel.price.total}</p>
                          <p className="text-xs text-gray-500">total stay</p>
                        </div>
                      </div>
                      {hotel.distance_km && (
                        <p className="text-sm text-gray-600 mb-2">
                          <MapPin size={14} className="inline mr-1" />
                          {hotel.distance_km.toFixed(1)} km from property
                        </p>
                      )}
                      {hotel.description && (
                        <p className="text-xs text-gray-500 line-clamp-2">{hotel.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loading && hotels.length === 0 && flights.length === 0 && (
            <div className="text-center py-12">
              <Plane size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Enter your travel details and click search to find flights and hotels</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex justify-between items-center">
          <p className="text-xs text-gray-500">
            💡 Powered by Amadeus Travel API
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
