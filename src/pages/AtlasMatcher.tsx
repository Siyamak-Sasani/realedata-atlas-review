import React, { useState, useEffect } from 'react';
import { Loader2, Search, MapPin, Bed, Bath, Square, DollarSign, TrendingUp, Clock, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '../services/api';
import type { GroupedAreas, DubaiArea } from '../types';
import { getToken } from '../utils/auth';

interface BuyerRequirements {
  budget_min: number;
  budget_max: number;
  bedrooms: number;
  locations: string[];
  property_types?: string[];
  must_haves?: string[];
  timeline?: string;
  investment_goal?: string;
}

interface PropertyMatch {
  property_id: string;
  match_score: number;
  reasons: string[];
  highlights: string[];
  cautions?: string[];
  building_name?: string;
  unit_code?: string;
  price_aed?: number;
  total_area?: number;
  bedrooms?: number;
  bathrooms?: number;
  location?: string;
  developer?: string;
  price_per_sqft?: number;
  handover_date?: string;
  investment_score?: number;
}

interface MatchResults {
  matches: PropertyMatch[];
  total_analyzed: number;
  processing_time_ms: number;
  powered_by: string;
}

const AtlasMatcher: React.FC = () => {
  const [requirements, setRequirements] = useState<BuyerRequirements>({
    budget_min: 2000000,
    budget_max: 3000000,
    bedrooms: 2,
    locations: ['Dubai Marina'],
    property_types: ['Apartment'],
    must_haves: [],
    timeline: 'flexible',
    investment_goal: 'balanced'
  });

  const [results, setResults] = useState<MatchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocations, setSelectedLocations] = useState<string[]>(['Dubai Marina']);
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
        toast.error('Failed to load areas');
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

  // Get tier badge color
  const getTierColor = (tier: number | null): string => {
    switch (tier) {
      case 1: return 'bg-amber-100 text-amber-800';
      case 2: return 'bg-blue-100 text-blue-800';
      case 3: return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const propertyTypes = ['Apartment', 'Villa', 'Townhouse', 'Penthouse'];
  const mustHaveFeatures = ['Sea View', 'Near Metro', 'Good Schools Nearby', 'Ready Now', 'Flexible Payment Plan'];
  const timelines = [
    { value: 'ready_now', label: 'Ready Now' },
    { value: '6_months', label: 'Within 6 Months' },
    { value: '1_year', label: 'Within 1 Year' },
    { value: 'flexible', label: 'Flexible' }
  ];
  const investmentGoals = [
    { value: 'rental_income', label: 'Rental Income' },
    { value: 'appreciation', label: 'Capital Appreciation' },
    { value: 'balanced', label: 'Balanced' },
    { value: 'low_risk', label: 'Low Risk' }
  ];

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
  };

  const handleMustHaveToggle = (feature: string) => {
    setRequirements(prev => ({
      ...prev,
      must_haves: prev.must_haves?.includes(feature)
        ? prev.must_haves.filter(f => f !== feature)
        : [...(prev.must_haves || []), feature]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🎯 Atlas Matcher: Starting search...');
    setLoading(true);
    setResults(null);
    setError(null);

    try {
      // If "All Dubai" is selected, send empty array to search ALL locations
      const finalRequirements = {
        ...requirements,
        locations: selectedLocations.includes('All Dubai') ? [] : selectedLocations
      };

      console.log('📋 Search criteria:', finalRequirements);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch('/api/v1/atlas/matcher/find-matches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken() || ''}`
        },
        body: JSON.stringify(finalRequirements),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      console.log('📡 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error:', errorText);
        throw new Error(`Search failed (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Found matches:', data.matches?.length || 0);
      setResults(data);
      toast.success(`Found ${data.matches?.length || 0} perfect matches!`);
    } catch (err) {
      console.error('❌ Atlas Matcher error:', err);
      const errorMessage = err instanceof Error
        ? (err.name === 'AbortError' ? 'Search timed out. Please try again.' : err.message)
        : 'Failed to find matches. Please try again.';
      toast.error(errorMessage);
      setError(errorMessage);
      setResults(null);
    } finally {
      setLoading(false);
      console.log('🏁 Search completed');
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-100';
    if (score >= 80) return 'text-blue-600 bg-blue-100';
    if (score >= 70) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">🎯 Atlas Matcher</h1>
        <p className="text-lg text-gray-600">
          Find perfect property matches in seconds using AI-powered analysis
        </p>
        <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
          <span className="flex items-center">
            <Clock className="w-4 h-4 mr-1" />
            &lt; 5 seconds
          </span>
          <span className="flex items-center">
            <TrendingUp className="w-4 h-4 mr-1" />
            200k+ properties
          </span>
          <span className="flex items-center">
            <Star className="w-4 h-4 mr-1" />
            TOP 10 matches
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Requirements Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Search className="w-5 h-5 mr-2" />
              Buyer Requirements
            </h2>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Budget Range */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Budget Range (AED)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min Budget"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={requirements.budget_min}
                  onChange={(e) => setRequirements(prev => ({
                    ...prev,
                    budget_min: parseInt(e.target.value) || 0
                  }))}
                  min="0"
                />
                <input
                  type="number"
                  placeholder="Max Budget"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={requirements.budget_max}
                  onChange={(e) => setRequirements(prev => ({
                    ...prev,
                    budget_max: parseInt(e.target.value) || 0
                  }))}
                  min="0"
                />
              </div>
            </div>

            {/* Bedrooms */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bedrooms
              </label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={requirements.bedrooms.toString()}
                onChange={(e) => setRequirements(prev => ({
                  ...prev,
                  bedrooms: parseInt(e.target.value)
                }))}
              >
                <option value="0">Studio</option>
                <option value="1">1 Bedroom</option>
                <option value="2">2 Bedrooms</option>
                <option value="3">3 Bedrooms</option>
                <option value="4">4 Bedrooms</option>
                <option value="5">5+ Bedrooms</option>
              </select>
            </div>

            {/* Locations */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Locations
              </label>
              {areasLoading ? (
                <div className="flex items-center justify-center p-4 border border-gray-200 rounded-lg">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                  <span className="ml-2 text-sm text-gray-500">Loading areas...</span>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto p-2 border border-gray-200 rounded-lg space-y-3">
                  {/* All Dubai Option */}
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-200">
                    <input
                      type="checkbox"
                      id="all-dubai"
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      checked={selectedLocations.includes('All Dubai')}
                      onChange={() => handleLocationToggle('All Dubai')}
                    />
                    <label htmlFor="all-dubai" className="text-sm font-medium text-gray-900 cursor-pointer">
                      All Dubai
                    </label>
                  </div>

                  {groupedAreas && (
                    <>
                      {/* Tier 1 - Premium Areas */}
                      {groupedAreas.tier1.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Premium Areas</h4>
                          <div className="grid grid-cols-2 gap-1">
                            {groupedAreas.tier1.map((area) => (
                              <div key={area.name} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`loc-${area.name}`}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                  checked={selectedLocations.includes(area.name)}
                                  onChange={() => handleLocationToggle(area.name)}
                                />
                                <label htmlFor={`loc-${area.name}`} className="text-sm text-gray-700 cursor-pointer flex items-center gap-1">
                                  {area.name}
                                  {formatYield(area) && (
                                    <span className="text-xs text-green-600">({formatYield(area)})</span>
                                  )}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Tier 2 - High Demand Areas */}
                      {groupedAreas.tier2.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">High Demand Areas</h4>
                          <div className="grid grid-cols-2 gap-1">
                            {groupedAreas.tier2.map((area) => (
                              <div key={area.name} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`loc-${area.name}`}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                  checked={selectedLocations.includes(area.name)}
                                  onChange={() => handleLocationToggle(area.name)}
                                />
                                <label htmlFor={`loc-${area.name}`} className="text-sm text-gray-700 cursor-pointer flex items-center gap-1">
                                  {area.name}
                                  {formatYield(area) && (
                                    <span className="text-xs text-green-600">({formatYield(area)})</span>
                                  )}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Tier 3 - Emerging Areas */}
                      {groupedAreas.tier3.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1">Emerging Areas (High Yield)</h4>
                          <div className="grid grid-cols-2 gap-1">
                            {groupedAreas.tier3.map((area) => (
                              <div key={area.name} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`loc-${area.name}`}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                  checked={selectedLocations.includes(area.name)}
                                  onChange={() => handleLocationToggle(area.name)}
                                />
                                <label htmlFor={`loc-${area.name}`} className="text-sm text-gray-700 cursor-pointer flex items-center gap-1">
                                  {area.name}
                                  {formatYield(area) && (
                                    <span className="text-xs text-green-600">({formatYield(area)})</span>
                                  )}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Developer Communities */}
                      {groupedAreas.developer_community.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-purple-700 uppercase tracking-wide mb-1">Developer Communities</h4>
                          <div className="grid grid-cols-2 gap-1">
                            {groupedAreas.developer_community.map((area) => (
                              <div key={area.name} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`loc-${area.name}`}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                  checked={selectedLocations.includes(area.name)}
                                  onChange={() => handleLocationToggle(area.name)}
                                />
                                <label htmlFor={`loc-${area.name}`} className="text-sm text-gray-700 cursor-pointer flex items-center gap-1">
                                  {area.name}
                                  {formatYield(area) && (
                                    <span className="text-xs text-green-600">({formatYield(area)})</span>
                                  )}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Traditional Areas */}
                      {groupedAreas.traditional.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Established Areas</h4>
                          <div className="grid grid-cols-2 gap-1">
                            {groupedAreas.traditional.map((area) => (
                              <div key={area.name} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`loc-${area.name}`}
                                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                  checked={selectedLocations.includes(area.name)}
                                  onChange={() => handleLocationToggle(area.name)}
                                />
                                <label htmlFor={`loc-${area.name}`} className="text-sm text-gray-700 cursor-pointer flex items-center gap-1">
                                  {area.name}
                                  {formatYield(area) && (
                                    <span className="text-xs text-green-600">({formatYield(area)})</span>
                                  )}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Property Types */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Property Types
              </label>
              <div className="grid grid-cols-2 gap-2">
                {propertyTypes.map((type) => (
                  <div key={type} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={type}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      checked={requirements.property_types?.includes(type) || false}
                      onChange={(e) => {
                        setRequirements(prev => ({
                          ...prev,
                          property_types: e.target.checked
                            ? [...(prev.property_types || []), type]
                            : prev.property_types?.filter(t => t !== type) || []
                        }));
                      }}
                    />
                    <label htmlFor={type} className="text-sm text-gray-700 cursor-pointer">
                      {type}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Must-Have Features */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Must-Have Features
              </label>
              <div className="space-y-2">
                {mustHaveFeatures.map((feature) => (
                  <div key={feature} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={feature}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                      checked={requirements.must_haves?.includes(feature) || false}
                      onChange={() => handleMustHaveToggle(feature)}
                    />
                    <label htmlFor={feature} className="text-sm text-gray-700 cursor-pointer">
                      {feature}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Timeline
              </label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={requirements.timeline}
                onChange={(e) => setRequirements(prev => ({
                  ...prev,
                  timeline: e.target.value
                }))}
              >
                {timelines.map((timeline) => (
                  <option key={timeline.value} value={timeline.value}>
                    {timeline.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Investment Goal */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Investment Goal
              </label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={requirements.investment_goal}
                onChange={(e) => setRequirements(prev => ({
                  ...prev,
                  investment_goal: e.target.value
                }))}
              >
                {investmentGoals.map((goal) => (
                  <option key={goal.value} value={goal.value}>
                    {goal.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center font-medium transition-colors"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing 200,000+ Properties...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Find Perfect Matches
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {/* Loading State */}
          {loading && (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <Loader2 className="w-12 h-12 mx-auto text-blue-600 animate-spin mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Analyzing Properties...
              </h3>
              <p className="text-gray-600 text-sm">
                Our AI is searching through 200,000+ properties to find your perfect matches.
                This usually takes 5-15 seconds.
              </p>
            </div>
          )}

          {results && !loading && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-semibold text-gray-900">
                    🎯 TOP {results.matches.length} PERFECT MATCHES
                  </h2>
                  <span className="inline-block px-3 py-1 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">
                    {results.processing_time_ms}ms
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  Analyzed {results.total_analyzed.toLocaleString()} properties
                </p>
              </div>
              <div className="space-y-4">
                {results.matches.map((match, index) => (
                  <div key={match.property_id} className="bg-white border border-gray-200 rounded-lg p-4 border-l-4 border-l-blue-500">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          #{index + 1}
                        </span>
                        <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${getScoreColor(match.match_score)}`}>
                          {match.match_score}% Match
                        </span>
                      </div>
                      {match.investment_score && (
                        <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full border border-gray-300 text-gray-700">
                          Investment: {match.investment_score}/100
                        </span>
                      )}
                    </div>

                    <h3 className="font-semibold text-lg mb-2">
                      {match.building_name}, Unit {match.unit_code}
                    </h3>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div className="flex items-center text-sm text-gray-600">
                        <DollarSign className="w-4 h-4 mr-1" />
                        {match.price_aed ? formatPrice(match.price_aed) : 'N/A'}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Square className="w-4 h-4 mr-1" />
                        {match.total_area} sqft
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Bed className="w-4 h-4 mr-1" />
                        {match.bedrooms} Beds
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Bath className="w-4 h-4 mr-1" />
                        {match.bathrooms} Baths
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 mb-3">
                      <MapPin className="w-4 h-4 mr-1" />
                      {match.location} • {match.developer}
                    </div>

                    {match.price_per_sqft && (
                      <div className="text-sm text-gray-600 mb-3">
                        Price per sqft: {match.price_per_sqft.toLocaleString()} AED
                      </div>
                    )}

                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">🎯 Why This is Perfect:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {match.reasons.map((reason, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="text-green-500 mr-2">•</span>
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {match.highlights && match.highlights.length > 0 && (
                      <div className="mt-3">
                        <h4 className="font-medium text-sm">✨ Key Highlights:</h4>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {match.highlights.map((highlight, idx) => (
                            <span key={idx} className="inline-block px-2 py-1 text-xs font-semibold rounded-full border border-gray-300 text-gray-700">
                              {highlight}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {match.cautions && match.cautions.length > 0 && (
                      <div className="mt-3">
                        <h4 className="font-medium text-sm text-orange-600">⚠️ Considerations:</h4>
                        <ul className="text-sm text-orange-600 space-y-1">
                          {match.cautions.map((caution, idx) => (
                            <li key={idx} className="flex items-start">
                              <span className="mr-2">•</span>
                              {caution}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex space-x-2 mt-4">
                      <button className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        View Details
                      </button>
                      <button className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        Share with Client
                      </button>
                      <button className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        Ask Atlas About This
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && !loading && (
            <div className="bg-red-50 border border-red-200 rounded-lg shadow p-6">
              <div className="flex items-start gap-3">
                <div className="text-red-500 flex-shrink-0 mt-0.5">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-red-800 mb-1">Search Failed</h3>
                  <p className="text-red-700 text-sm">{error}</p>
                  <button
                    onClick={() => setError(null)}
                    className="mt-3 text-sm text-red-600 hover:text-red-800 underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          {!results && !loading && !error && (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-gray-400 mb-4">
                <Search className="w-12 h-12 mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Ready to Find Perfect Matches?
              </h3>
              <p className="text-gray-600">
                Fill in the buyer requirements and click "Find Perfect Matches" to get AI-powered property recommendations.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AtlasMatcher;
