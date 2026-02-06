import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Building2, DollarSign, Users, Activity, Download, RefreshCw } from 'lucide-react';
import { BusinessOverviewSkeleton } from '../components/SkeletonLoader';
import { ContextualTip } from '../components/ContextualTip';
import { getToken } from '../utils/auth';

interface BusinessMetrics {
  total_active_listings: number;
  active_developers: number;
  avg_price: number;
  min_price: number;
  max_price: number;
  total_inventory_value: number;
  inventory_breakdown: {
    Studio: number;
    '1BR': number;
    '2BR': number;
    '3BR': number;
    '4+BR': number;
  };
  property_types: { [key: string]: number };
}

interface Developer {
  name: string;
  property_count: number;
  avg_price: number;
  total_value: number;
}

interface Analytics {
  total_analytics_events: number;
  event_breakdown: Array<{ type: string; count: number }>;
  top_searches: Array<{ query: string; count: number }>;
}

const BusinessOverview: React.FC = () => {
  const [metrics, setMetrics] = useState<BusinessMetrics | null>(null);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState<'overview' | 'developers' | 'analytics'>('overview');

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      // OPTIMIZED: Single API call instead of 3 separate requests (66% reduction)
      const response = await fetch('/api/v1/overview', { headers });
      const data = await response.json();
      
      // Destructure consolidated response
      setMetrics(data.metrics);
      setDevelopers(data.developers || []);
      setAnalytics(data.analytics);

    } catch (error) {
      console.error('Error fetching business data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (value: number) => {
    if (value >= 1_000_000_000) {
      return `AED ${(value / 1_000_000_000).toFixed(2)}B`;
    }
    if (value >= 1_000_000) {
      return `AED ${(value / 1_000_000).toFixed(2)}M`;
    }
    if (value >= 1_000) {
      return `AED ${(value / 1_000).toFixed(0)}K`;
    }
    return `AED ${value.toLocaleString()}`;
  };

  const exportToCSV = () => {
    if (!metrics || !developers) return;

    const csvData = [
      ['Business Overview - EXP Dubai & Canada'],
      [''],
      ['Key Metrics'],
      ['Total Listings', metrics.total_active_listings],
      ['Active Developers', metrics.active_developers],
      ['Average Price', metrics.avg_price],
      ['Total Value', metrics.total_inventory_value],
      [''],
      ['Top Developers'],
      ['Name', 'Properties', 'Avg Price', 'Total Value'],
      ...developers.slice(0, 10).map(dev => [
        dev.name,
        dev.property_count,
        dev.avg_price,
        dev.total_value
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `business-overview-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return <BusinessOverviewSkeleton />;
  }

  if (!metrics) {
    return <div className="p-8 text-center text-gray-600">No data available</div>;
  }


  return (
    <div className="p-3 sm:p-4 md:p-6 min-h-screen">
      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold ai-gradient-text mb-1 sm:mb-2">Business Intelligence</h1>
          <p className="text-slate-400 text-sm sm:text-base">EXP Dubai & Canada - AI-Powered Analytics Dashboard</p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 ai-card rounded-xl hover:scale-105 transition-all duration-300 text-white text-sm sm:text-base touch-manipulation"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 hover:scale-105 ai-glow-effect text-sm sm:text-base touch-manipulation"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      <ContextualTip
        id="business-overview-export"
        type="success"
        title="📊 Export & Share Insights"
        message="Click 'Export CSV' to download your business metrics for analysis in Excel or Google Sheets. Perfect for board meetings and reports!"
      />

      {/* View Toggle */}
      <div className="mb-4 sm:mb-6 flex gap-1 sm:gap-2 ai-card p-1 rounded-xl w-full sm:w-fit overflow-x-auto">
        <button
          onClick={() => setSelectedView('overview')}
          className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-lg transition-all duration-300 text-sm sm:text-base whitespace-nowrap touch-manipulation ${
            selectedView === 'overview'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white ai-glow-effect'
              : 'text-slate-400 hover:bg-slate-700/50'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setSelectedView('developers')}
          className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-lg transition-all duration-300 text-sm sm:text-base whitespace-nowrap touch-manipulation ${
            selectedView === 'developers'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white ai-glow-effect'
              : 'text-slate-400 hover:bg-slate-700/50'
          }`}
        >
          Developers
        </button>
        <button
          onClick={() => setSelectedView('analytics')}
          className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-lg transition-all duration-300 text-sm sm:text-base whitespace-nowrap touch-manipulation ${
            selectedView === 'analytics'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white ai-glow-effect'
              : 'text-slate-400 hover:bg-slate-700/50'
          }`}
        >
          Analytics
        </button>
      </div>

      {/* Overview Tab */}
      {selectedView === 'overview' && (
        <>
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <div className="ai-card p-4 sm:p-6 rounded-xl group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg" style={{boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)'}}>
                    <Building2 className="w-6 h-6 text-white ai-icon-glow" />
                  </div>
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-slate-400 text-sm font-medium">Total Listings</h3>
                <p className="text-3xl font-bold text-white mt-2 ai-gradient-text">
                  {metrics.total_active_listings.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-2">Active properties</p>
              </div>
            </div>

            <div className="ai-card p-4 sm:p-6 rounded-xl group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg" style={{boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)'}}>
                    <DollarSign className="w-6 h-6 text-white ai-icon-glow" />
                  </div>
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-slate-400 text-sm font-medium">Portfolio Value</h3>
                <p className="text-2xl sm:text-3xl font-bold text-white mt-2 ai-gradient-text">
                  {formatCurrency(metrics.total_inventory_value)}
                </p>
                <p className="text-xs text-slate-500 mt-2">Total inventory</p>
              </div>
            </div>

            <div className="ai-card p-4 sm:p-6 rounded-xl group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg" style={{boxShadow: '0 8px 24px rgba(139, 92, 246, 0.4)'}}>
                    <BarChart3 className="w-6 h-6 text-white ai-icon-glow" />
                  </div>
                </div>
                <h3 className="text-slate-400 text-sm font-medium">Average Price</h3>
                <p className="text-2xl sm:text-3xl font-bold text-white mt-2 ai-gradient-text">
                  {formatCurrency(metrics.avg_price)}
                </p>
                <p className="text-xs text-slate-500 mt-2">Per property</p>
              </div>
            </div>

            <div className="ai-card p-4 sm:p-6 rounded-xl group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg" style={{boxShadow: '0 8px 24px rgba(249, 115, 22, 0.4)'}}>
                    <Users className="w-6 h-6 text-white ai-icon-glow" />
                  </div>
                </div>
                <h3 className="text-slate-400 text-sm font-medium">Active Developers</h3>
                <p className="text-3xl font-bold text-white mt-2 ai-gradient-text">
                  {metrics.active_developers}
                </p>
                <p className="text-xs text-slate-500 mt-2">With linked listings</p>
              </div>
            </div>
          </div>

          {/* Data Tables Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Inventory by Bedroom Type</h3>
              <div className="space-y-3">
                {Object.entries(metrics.inventory_breakdown).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700">{type}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-48 bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-blue-600 h-2.5 rounded-full" 
                          style={{ width: `${(count / metrics.total_active_listings) * 100}%` }}
                        />
                      </div>
                      <span className="text-lg font-bold text-gray-900 w-20 text-right">{count.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 5 Developers</h3>
              <div className="space-y-3">
                {developers.slice(0, 5).map((dev, idx) => (
                  <div key={dev.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        idx === 0 ? 'bg-yellow-100 text-yellow-800' :
                        idx === 1 ? 'bg-gray-100 text-gray-800' :
                        idx === 2 ? 'bg-orange-100 text-orange-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {idx + 1}
                      </span>
                      <span className="font-medium text-gray-700">{dev.name}</span>
                    </div>
                    <span className="text-lg font-bold text-gray-900">{dev.property_count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Price Range */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Price Range Analysis</h3>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-sm text-gray-600">Minimum Price</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(metrics.min_price)}</p>
              </div>
              <div className="flex-1 text-center">
                <p className="text-sm text-gray-600">Average Price</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(metrics.avg_price)}</p>
              </div>
              <div className="flex-1 text-right">
                <p className="text-sm text-gray-600">Maximum Price</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(metrics.max_price)}</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Developers Tab */}
      {selectedView === 'developers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Developer Performance Rankings</h3>
            <p className="text-sm text-gray-600 mt-1">Top performing developers by inventory and value</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Developer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Properties
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Avg Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Market Share
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {developers.map((dev, index) => {
                  const marketShare = ((dev.property_count / metrics.total_active_listings) * 100).toFixed(1);
                  return (
                    <tr key={dev.name} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-orange-100 text-orange-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{dev.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{dev.property_count.toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatCurrency(dev.avg_price)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{formatCurrency(dev.total_value)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${marketShare}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">{marketShare}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {selectedView === 'analytics' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Platform Activity</h3>
                <p className="text-sm text-gray-600">Total tracked events</p>
              </div>
            </div>
            <p className="text-4xl font-bold text-gray-900 mb-6">
              {analytics.total_analytics_events.toLocaleString()}
            </p>
            <div className="space-y-3">
              {analytics.event_breakdown.map(event => (
                <div key={event.type} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 capitalize">{event.type}</span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(event.count / analytics.total_analytics_events) * 100}%`
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-12 text-right">
                      {event.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Search Queries</h3>
            {analytics.top_searches && analytics.top_searches.length > 0 ? (
              <div className="space-y-3">
                {analytics.top_searches.map((search, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-900 flex-1">{search.query || 'General search'}</span>
                    <span className="text-sm font-medium text-blue-600 ml-3">
                      {search.count} searches
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No search data available yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessOverview;
