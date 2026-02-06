import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getToken } from '../utils/auth';

interface DeveloperPerformance {
  id: number;
  name: string;
  tier: number;
  category: string;
  total_projects: number;
  active_units: number;
  sold_units: number;
  total_units: number;
  conversion_rate: number;
  avg_price: number;
  min_price: number;
  max_price: number;
  avg_dom: number;
  new_units_period: number;
}

export default function DeveloperAnalytics() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [developers, setDevelopers] = useState<DeveloperPerformance[]>([]);
  const [sortField, setSortField] = useState<keyof DeveloperPerformance>('active_units');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const token = getToken();
      
      const response = await fetch(`/api/v1/analytics/developers/overview?days=${dateRange}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setDevelopers(data.developers || []);
      }
    } catch (error) {
      console.error('Error loading developer analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: keyof DeveloperPerformance) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedDevelopers = [...developers].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    
    if (typeof aVal === 'string') {
      return sortDirection === 'asc' 
        ? aVal.localeCompare(bVal as string)
        : (bVal as string).localeCompare(aVal);
    }
    
    return sortDirection === 'asc' 
      ? (aVal as number) - (bVal as number)
      : (bVal as number) - (aVal as number);
  });

  // Calculate summary metrics
  const totalProjects = developers.reduce((sum, d) => sum + d.total_projects, 0);
  const totalActiveUnits = developers.reduce((sum, d) => sum + d.active_units, 0);
  const totalSoldUnits = developers.reduce((sum, d) => sum + d.sold_units, 0);
  const avgConversionRate = developers.length > 0
    ? developers.reduce((sum, d) => sum + d.conversion_rate, 0) / developers.length
    : 0;

  const getTierBadge = (tier: number) => {
    const colors = {
      1: 'bg-yellow-100 text-yellow-800',
      2: 'bg-blue-100 text-blue-800',
      3: 'bg-gray-100 text-gray-800'
    };
    const labels = {
      1: 'Tier 1 - Luxury',
      2: 'Tier 2 - Mid-Market',
      3: 'Tier 3 - Affordable'
    };
    return { color: colors[tier as keyof typeof colors] || colors[3], label: labels[tier as keyof typeof labels] || 'Tier 3' };
  };

  const formatPrice = (price: number) => {
    if (price >= 1000000) return `AED ${(price / 1000000).toFixed(2)}M`;
    if (price >= 1000) return `AED ${(price / 1000).toFixed(0)}K`;
    return `AED ${price.toFixed(0)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading developer analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Developer Performance Analytics</h1>
          <p className="text-gray-600 mt-1">Track and compare performance across all developers</p>
        </div>
        
        {/* Date Range Selector */}
        <div className="flex gap-2">
          {['7', '30', '90', '365'].map((days) => (
            <button
              key={days}
              onClick={() => setDateRange(days)}
              className={`px-4 py-2 rounded-lg font-medium ${
                dateRange === days
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {days === '365' ? 'All Time' : `${days} days`}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Developers with Inventory</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{developers.length}</div>
          <div className="text-sm text-gray-500 mt-1">Have listings in selected period</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Total Projects</div>
          <div className="text-3xl font-bold text-blue-600 mt-2">{totalProjects.toLocaleString()}</div>
          <div className="text-sm text-gray-500 mt-1">Across all developers</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Active Units</div>
          <div className="text-3xl font-bold text-green-600 mt-2">{totalActiveUnits.toLocaleString()}</div>
          <div className="text-sm text-gray-500 mt-1">{totalSoldUnits.toLocaleString()} sold</div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm font-medium text-gray-600">Avg Conversion Rate</div>
          <div className="text-3xl font-bold text-purple-600 mt-2">{avgConversionRate.toFixed(1)}%</div>
          <div className="text-sm text-gray-500 mt-1">Listed → Sold</div>
        </div>
      </div>

      {/* Top Performers */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg shadow p-6 border border-yellow-200">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">🏆</span>
            <h3 className="text-lg font-bold text-gray-900">Most Active Units</h3>
          </div>
          {developers.slice(0, 3).map((dev, idx) => (
            <div key={dev.id} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-500">#{idx + 1}</span>
                <span className="font-medium text-gray-900">{dev.name}</span>
              </div>
              <span className="font-bold text-blue-600">{dev.active_units.toLocaleString()}</span>
            </div>
          ))}
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-6 border border-green-200">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">💰</span>
            <h3 className="text-lg font-bold text-gray-900">Highest Avg Price</h3>
          </div>
          {[...developers].sort((a, b) => b.avg_price - a.avg_price).slice(0, 3).map((dev, idx) => (
            <div key={dev.id} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-500">#{idx + 1}</span>
                <span className="font-medium text-gray-900">{dev.name}</span>
              </div>
              <span className="font-bold text-green-600">{formatPrice(dev.avg_price)}</span>
            </div>
          ))}
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6 border border-purple-200">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">📊</span>
            <h3 className="text-lg font-bold text-gray-900">Best Conversion Rate</h3>
          </div>
          {[...developers].sort((a, b) => b.conversion_rate - a.conversion_rate).slice(0, 3).map((dev, idx) => (
            <div key={dev.id} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-500">#{idx + 1}</span>
                <span className="font-medium text-gray-900">{dev.name}</span>
              </div>
              <span className="font-bold text-purple-600">{dev.conversion_rate.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">All Developers Performance</h2>
          <p className="text-sm text-gray-600 mt-1">Click column headers to sort • Click developer name to view details</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  onClick={() => handleSort('name')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Developer
                    {sortField === 'name' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('tier')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Tier
                    {sortField === 'tier' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('total_projects')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Projects
                    {sortField === 'total_projects' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('active_units')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Active Units
                    {sortField === 'active_units' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('conversion_rate')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Conversion
                    {sortField === 'conversion_rate' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('avg_price')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Avg Price
                    {sortField === 'avg_price' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('avg_dom')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Avg DOM
                    {sortField === 'avg_dom' && <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedDevelopers.map((dev) => {
                const tierInfo = getTierBadge(dev.tier);
                return (
                  <tr key={dev.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{dev.name}</div>
                      <div className="text-xs text-gray-500">{dev.category}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded ${tierInfo.color}`}>
                        Tier {dev.tier}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {dev.total_projects}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{dev.active_units.toLocaleString()}</div>
                      <div className="text-xs text-gray-500">{dev.sold_units} sold</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-full bg-gray-200 rounded-full h-2 max-w-[100px]">
                          <div 
                            className="bg-green-600 h-2 rounded-full" 
                            style={{ width: `${Math.min(dev.conversion_rate, 100)}%` }}
                          />
                        </div>
                        <span className="ml-2 text-sm font-medium text-gray-900">{dev.conversion_rate.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatPrice(dev.avg_price)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded ${
                        dev.avg_dom < 30 ? 'bg-green-100 text-green-800' :
                        dev.avg_dom < 60 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {dev.avg_dom.toFixed(0)} days
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => navigate(`/developers/${dev.id}`)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        View Details →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
