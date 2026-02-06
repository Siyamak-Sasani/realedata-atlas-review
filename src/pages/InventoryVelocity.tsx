import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getToken } from '../utils/auth';

interface VelocityMetrics {
  avg_days_on_market: number;
  total_active_listings: number;
  listings_sold: number;
  conversion_rate: number;
  stale_inventory_count: number;
  trend_direction: 'up' | 'down' | 'stable';
  trend_percentage: number;
}

interface DOMDistribution {
  range: string;
  count: number;
  percentage: number;
  color: string;
}

interface DOMByType {
  property_type: string;
  avg_dom: number;
  count: number;
}

interface StaleInventory {
  id: string;
  building_name: string;
  location: string;
  days_on_market: number;
  price_aed: number;
  property_type: string;
  bedrooms: number;
}

export default function InventoryVelocity() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<VelocityMetrics | null>(null);
  const [domDistribution, setDomDistribution] = useState<DOMDistribution[]>([]);
  const [domByType, setDomByType] = useState<DOMByType[]>([]);
  const [staleInventory, setStaleInventory] = useState<StaleInventory[]>([]);

  useEffect(() => {
    loadAnalyticsData();
  }, [dateRange]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = getToken();
      
      const [metricsRes, distributionRes, byTypeRes, staleRes] = await Promise.all([
        fetch(`/api/v1/analytics/inventory-velocity?days=${dateRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`/api/v1/analytics/dom-distribution?days=${dateRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`/api/v1/analytics/dom-by-type?days=${dateRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`/api/v1/analytics/stale-inventory`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (metricsRes.ok) setMetrics(await metricsRes.json());
      if (distributionRes.ok) setDomDistribution(await distributionRes.json());
      if (byTypeRes.ok) setDomByType(await byTypeRes.json());
      if (staleRes.ok) setStaleInventory(await staleRes.json());
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Velocity Dashboard</h1>
          <p className="text-gray-600 mt-1">Track sales velocity, pricing trends, and inventory health</p>
        </div>
        
        {/* Date Range Selector */}
        <div className="flex gap-2">
          {['7', '30', '90'].map((days) => (
            <button
              key={days}
              onClick={() => setDateRange(days)}
              className={`px-4 py-2 rounded-lg font-medium ${
                dateRange === days
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Last {days} days
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Avg Days on Market</div>
          <div className="text-3xl font-bold text-blue-600 mt-2">
            {metrics?.avg_days_on_market?.toFixed(1) || '0'}
          </div>
          {metrics && (
            <div className={`text-sm mt-2 ${
              metrics.trend_direction === 'down' ? 'text-green-600' : 
              metrics.trend_direction === 'up' ? 'text-red-600' : 'text-gray-600'
            }`}>
              {metrics.trend_direction === 'down' ? '↓' : metrics.trend_direction === 'up' ? '↑' : '→'}
              {' '}{metrics.trend_percentage.toFixed(1)}% vs last period
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Active Listings</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">
            {metrics?.total_active_listings?.toLocaleString() || '0'}
          </div>
          <div className="text-sm text-gray-500 mt-2">Currently available</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Listings Sold</div>
          <div className="text-3xl font-bold text-green-600 mt-2">
            {metrics?.listings_sold?.toLocaleString() || '0'}
          </div>
          <div className="text-sm text-gray-500 mt-2">This period</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Conversion Rate</div>
          <div className="text-3xl font-bold text-purple-600 mt-2">
            {metrics?.conversion_rate?.toFixed(1) || '0'}%
          </div>
          <div className="text-sm text-gray-500 mt-2">Listed → Sold</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Stale Inventory</div>
          <div className="text-3xl font-bold text-orange-600 mt-2">
            {metrics?.stale_inventory_count?.toLocaleString() || '0'}
          </div>
          <div className="text-sm text-gray-500 mt-2">60+ days on market</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6">
        {/* DOM Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Days on Market Distribution</h3>
          <div className="space-y-3">
            {domDistribution.map((range, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{range.range}</span>
                  <span className="text-gray-600">{range.count} ({range.percentage.toFixed(1)}%)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${range.color}`}
                    style={{ width: `${range.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* DOM by Property Type */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Avg DOM by Property Type</h3>
          <div className="space-y-3">
            {domByType.map((type, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-sm">{type.property_type}</span>
                    <span className="text-sm text-gray-600">{type.avg_dom.toFixed(1)} days</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${Math.min((type.avg_dom / 100) * 100, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="ml-4 text-xs text-gray-500">{type.count} units</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stale Inventory Alert */}
      {staleInventory.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <h3 className="text-lg font-bold text-orange-900 mb-4">
            ⚠️ Stale Inventory Alert ({staleInventory.length} properties)
          </h3>
          <div className="bg-white rounded-lg overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Property</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">DOM</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {staleInventory.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.building_name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.location}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.property_type}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                        {item.days_on_market} days
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      AED {item.price_aed.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <button className="text-blue-600 hover:text-blue-800 font-medium">
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
