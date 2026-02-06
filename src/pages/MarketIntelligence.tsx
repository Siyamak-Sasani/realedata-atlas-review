import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { getToken } from '../utils/auth';
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  Activity,
  MapPin,
  Building2,
  DollarSign,
  Clock,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  PieChart,
  Calendar
} from 'lucide-react';

interface MarketReport {
  generated_at: string;
  period_days: number;
  velocity: {
    total_movements: number;
    new_listings: number;
    sales: number;
    price_changes: number;
    delistings: number;
    relistings: number;
    avg_daily_movements: number;
    velocity_index: number;
  };
  price_trends: {
    total_price_changes: number;
    avg_change_percent: number;
    increases: number;
    decreases: number;
    avg_increase_percent: number;
    avg_decrease_percent: number;
    market_direction: string;
    top_increasing_areas: Array<{ area: string; avg_change: number; count: number }>;
    top_decreasing_areas: Array<{ area: string; avg_change: number; count: number }>;
  };
  top_areas: Array<{
    area: string;
    new_listings: number;
    sales: number;
    price_changes: number;
    avg_price: number;
    total_activity: number;
    velocity_score: number;
  }>;
  top_developers: Array<{
    developer: string;
    new_listings: number;
    sales: number;
    avg_price: number;
    total_activity: number;
    conversion_rate: number;
  }>;
  summary: {
    market_health: string;
    health_description: string;
    price_direction: string;
    price_description: string;
    recommendation: string;
  };
}

interface Movement {
  id: number;
  property_id: string;
  movement_type: string;
  area: string;
  developer: string;
  price: number;
  metadata: Record<string, unknown>;
  recorded_at: string;
  building_name: string;
  unit_no: string;
  bedrooms: number;
}

export default function MarketIntelligence() {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<MarketReport | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [periodDays, setPeriodDays] = useState(30);
  const [movementFilter, setMovementFilter] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'overview' | 'areas' | 'developers' | 'movements'>('overview');

  useEffect(() => {
    loadData();
  }, [periodDays]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [reportRes, movementsRes] = await Promise.all([
        axios.get(`/api/v1/intelligence/market-report?days=${periodDays}`, { headers }),
        axios.get(`/api/v1/intelligence/inventory-movements?days=7&limit=20`, { headers })
      ]);

      if (reportRes.data.success) {
        setReport(reportRes.data.report);
      }

      if (movementsRes.data.success) {
        setMovements(movementsRes.data.movements);
      }
    } catch (error: unknown) {
      console.error('Error loading market intelligence:', error);
      const axiosError = error as { response?: { data?: { detail?: string } } };
      toast.error(axiosError.response?.data?.detail || 'Failed to load market intelligence');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number | null) => {
    if (!price) return '—';
    if (price >= 1000000) {
      return `AED ${(price / 1000000).toFixed(1)}M`;
    }
    return `AED ${price.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'new_listing':
        return <ArrowUpRight className="w-4 h-4 text-green-500" />;
      case 'sold':
        return <DollarSign className="w-4 h-4 text-blue-500" />;
      case 'price_change':
        return <TrendingUp className="w-4 h-4 text-amber-500" />;
      case 'delisted':
        return <ArrowDownRight className="w-4 h-4 text-red-500" />;
      case 'relisted':
        return <RefreshCw className="w-4 h-4 text-purple-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getMovementLabel = (type: string) => {
    const labels: Record<string, string> = {
      new_listing: 'New Listing',
      sold: 'Sold',
      price_change: 'Price Change',
      delisted: 'Delisted',
      relisted: 'Relisted'
    };
    return labels[type] || type;
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy':
        return 'text-green-500 bg-green-100';
      case 'moderate':
        return 'text-amber-500 bg-amber-100';
      case 'slow':
        return 'text-red-500 bg-red-100';
      default:
        return 'text-gray-500 bg-gray-100';
    }
  };

  if (loading && !report) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
          <Link to="/" className="hover:text-blue-600">Admin</Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Market Intelligence</span>
        </div>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Market Intelligence</h1>
            <p className="text-gray-600 mt-1">Real-time property market analytics and trends</p>
          </div>
          <div className="flex gap-3 items-center">
            <select
              value={periodDays}
              onChange={(e) => setPeriodDays(Number(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={60}>Last 60 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Market Health Summary */}
      {report?.summary && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className={`px-4 py-2 rounded-full font-semibold capitalize ${getHealthColor(report.summary.market_health)}`}>
                {report.summary.market_health} Market
              </div>
              <div>
                <p className="text-gray-700 font-medium">{report.summary.health_description}</p>
                <p className="text-gray-500 text-sm mt-1">{report.summary.price_description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Calendar className="w-4 h-4" />
              Generated: {report.generated_at ? formatDate(report.generated_at) : 'N/A'}
            </div>
          </div>
          <div className="mt-4 p-4 bg-indigo-50 rounded-lg border border-indigo-100">
            <p className="text-sm font-medium text-indigo-900">
              <strong>Recommendation:</strong> {report.summary.recommendation}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {['overview', 'areas', 'developers', 'movements'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as typeof activeTab)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === tab
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && report && (
        <>
          {/* Velocity Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Movements</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {report.velocity.total_movements?.toLocaleString() || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {report.velocity.avg_daily_movements?.toFixed(1) || 0} avg/day
                  </p>
                </div>
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <Activity className="w-6 h-6 text-indigo-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">New Listings</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">
                    {report.velocity.new_listings?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <ArrowUpRight className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Sales</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">
                    {report.velocity.sales?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">Price Changes</p>
                  <p className="text-3xl font-bold text-amber-600 mt-1">
                    {report.velocity.price_changes?.toLocaleString() || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Price Trends */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-600" />
                Price Trend Summary
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">Market Direction</span>
                  <span className={`font-semibold capitalize ${
                    report.price_trends.market_direction === 'bullish' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {report.price_trends.market_direction}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">Avg Change</span>
                  <span className={`font-semibold ${
                    report.price_trends.avg_change_percent >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {report.price_trends.avg_change_percent >= 0 ? '+' : ''}
                    {report.price_trends.avg_change_percent?.toFixed(1) || 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowUpRight className="w-4 h-4 text-green-500" />
                    <span className="text-gray-600">Increases</span>
                  </div>
                  <span className="font-semibold text-green-600">
                    {report.price_trends.increases || 0} (+{report.price_trends.avg_increase_percent?.toFixed(1) || 0}% avg)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowDownRight className="w-4 h-4 text-red-500" />
                    <span className="text-gray-600">Decreases</span>
                  </div>
                  <span className="font-semibold text-red-600">
                    {report.price_trends.decreases || 0} ({report.price_trends.avg_decrease_percent?.toFixed(1) || 0}% avg)
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-indigo-600" />
                Velocity Index
              </h3>
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="text-6xl font-bold text-indigo-600">
                    {report.velocity.velocity_index?.toFixed(1) || 0}
                  </div>
                  <p className="text-gray-500 mt-2">movements per day</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    {report.velocity.delistings || 0}
                  </div>
                  <div className="text-xs text-gray-500">Delistings</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    {report.velocity.relistings || 0}
                  </div>
                  <div className="text-xs text-gray-500">Relistings</div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Areas Tab */}
      {activeTab === 'areas' && report && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-indigo-600" />
              Top Areas by Activity
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Rank</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Area</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">New Listings</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Sales</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Price Changes</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Avg Price</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Velocity Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.top_areas?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500">
                      No area data available for this period
                    </td>
                  </tr>
                ) : (
                  report.top_areas?.map((area, index) => (
                    <tr key={area.area} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-semibold ${
                          index < 3 ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-medium text-gray-900">{area.area || 'Unknown'}</td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center gap-1 text-green-600">
                          <ArrowUpRight className="w-4 h-4" />
                          {area.new_listings}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center gap-1 text-blue-600">
                          <DollarSign className="w-4 h-4" />
                          {area.sales}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-gray-600">{area.price_changes}</td>
                      <td className="py-4 px-6 text-right text-gray-600">{formatPrice(area.avg_price)}</td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700">
                          {area.velocity_score?.toFixed(1)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Developers Tab */}
      {activeTab === 'developers' && report && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" />
              Developer Performance
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Rank</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Developer</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">New Listings</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Sales</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Avg Price</th>
                  <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Conversion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.top_developers?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      No developer data available for this period
                    </td>
                  </tr>
                ) : (
                  report.top_developers?.map((dev, index) => (
                    <tr key={dev.developer} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-semibold ${
                          index < 3 ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-medium text-gray-900">{dev.developer || 'Unknown'}</td>
                      <td className="py-4 px-6 text-center text-gray-600">{dev.new_listings}</td>
                      <td className="py-4 px-6 text-center text-gray-600">{dev.sales}</td>
                      <td className="py-4 px-6 text-right text-gray-600">{formatPrice(dev.avg_price)}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          dev.conversion_rate >= 50 ? 'bg-green-100 text-green-700' :
                          dev.conversion_rate >= 25 ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {dev.conversion_rate?.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Movements Tab */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              Recent Inventory Movements
            </h3>
            <select
              value={movementFilter}
              onChange={(e) => setMovementFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">All Types</option>
              <option value="new_listing">New Listings</option>
              <option value="sold">Sales</option>
              <option value="price_change">Price Changes</option>
              <option value="delisted">Delisted</option>
              <option value="relisted">Relisted</option>
            </select>
          </div>
          <div className="divide-y divide-gray-100">
            {movements.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                No movements recorded yet. Start uploading properties to track market activity.
              </div>
            ) : (
              movements
                .filter(m => !movementFilter || m.movement_type === movementFilter)
                .map((movement) => (
                  <div key={movement.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                        {getMovementIcon(movement.movement_type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">
                            {movement.building_name || 'Unknown Property'}
                          </span>
                          {movement.unit_no && (
                            <span className="text-gray-500">Unit {movement.unit_no}</span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            movement.movement_type === 'new_listing' ? 'bg-green-100 text-green-700' :
                            movement.movement_type === 'sold' ? 'bg-blue-100 text-blue-700' :
                            movement.movement_type === 'price_change' ? 'bg-amber-100 text-amber-700' :
                            movement.movement_type === 'delisted' ? 'bg-red-100 text-red-700' :
                            'bg-purple-100 text-purple-700'
                          }`}>
                            {getMovementLabel(movement.movement_type)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                          {movement.area && <span>{movement.area}</span>}
                          {movement.developer && <span>by {movement.developer}</span>}
                          {movement.price && <span>{formatPrice(movement.price)}</span>}
                        </div>
                        {movement.metadata && Object.keys(movement.metadata).length > 0 && (
                          <div className="mt-2 text-xs text-gray-500">
                            {movement.metadata.change_percent && (
                              <span className={movement.metadata.change_amount as number > 0 ? 'text-green-600' : 'text-red-600'}>
                                {(movement.metadata.change_amount as number) > 0 ? '+' : ''}
                                {(movement.metadata.change_percent as number)?.toFixed(1)}% price change
                              </span>
                            )}
                            {movement.metadata.days_on_market && (
                              <span> • {String(movement.metadata.days_on_market)} days on market</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-sm text-gray-400">
                        {formatDate(movement.recorded_at)}
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
