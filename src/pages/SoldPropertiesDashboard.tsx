import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Loader2, Download, RefreshCw, TrendingUp, Calendar, DollarSign, Clock } from 'lucide-react';
import { getToken } from '../utils/auth';

interface SoldProperty {
  id: string;
  building_name: string;
  project_name: string;
  location: string;
  developer: string;
  bedrooms: number;
  area_sqft: number;
  price_aed: number;
  sold_price_aed: number | null;
  sold_date: string | null;
  marked_sold_at: string | null;
  dld_transaction_id: string | null;
}

interface SoldStats {
  total_sold: number;
  sold_this_month: number;
  avg_days_on_market: number;
  total_value: number;
  enriched_count: number;
  enrichment_percentage: number;
}

export default function SoldPropertiesDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SoldStats | null>(null);
  const [properties, setProperties] = useState<SoldProperty[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [enriching, setEnriching] = useState(false);
  const [filters, setFilters] = useState({
    developer: '',
    enrichedOnly: false
  });

  const limit = 25;

  useEffect(() => {
    loadData();
  }, [page, filters.enrichedOnly]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      // Load stats and properties in parallel
      const [statsRes, propertiesRes] = await Promise.all([
        axios.get('/api/v1/sold-properties/stats', { headers }),
        axios.get(`/api/v1/sold-properties/list?skip=${(page - 1) * limit}&limit=${limit}&enriched_only=${filters.enrichedOnly}`, { headers })
      ]);

      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
      }

      if (propertiesRes.data.success) {
        setProperties(propertiesRes.data.properties);
        setTotal(propertiesRes.data.total);
      }
    } catch (error: any) {
      console.error('Error loading sold properties:', error);
      toast.error(error.response?.data?.detail || 'Failed to load sold properties');
    } finally {
      setLoading(false);
    }
  };

  const startEnrichment = async () => {
    try {
      setEnriching(true);
      const token = getToken();
      const response = await axios.post(
        '/api/v1/sold-properties/enrich-all',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        toast.success('DLD enrichment started in background');
      }
    } catch (error: any) {
      console.error('Error starting enrichment:', error);
      toast.error(error.response?.data?.detail || 'Failed to start enrichment');
    } finally {
      setEnriching(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Property', 'Location', 'Developer', 'Bedrooms', 'Area', 'Listed Price', 'Sold Price', 'Sold Date', 'Days on Market'];
    const rows = properties.map(p => [
      p.building_name || p.project_name || 'Unknown',
      p.location,
      p.developer,
      p.bedrooms || '',
      p.area_sqft || '',
      p.price_aed || '',
      p.sold_price_aed || '',
      p.sold_date || p.marked_sold_at?.split('T')[0] || '',
      p.marked_sold_at ? Math.floor((Date.now() - new Date(p.marked_sold_at).getTime()) / (1000 * 60 * 60 * 24)) : ''
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sold-properties-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('CSV exported successfully');
  };

  const formatPrice = (price: number | null) => {
    if (!price) return '—';
    return `AED ${price.toLocaleString()}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const totalPages = Math.ceil(total / limit);

  if (loading && !stats) {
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
          <span className="text-gray-900 font-medium">Sold Properties</span>
        </div>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sold Properties Dashboard</h1>
            <p className="text-gray-600 mt-1">Track properties that have been sold and their transaction details</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={startEnrichment}
              disabled={enriching}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {enriching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Enriching...
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4" />
                  Enrich with DLD
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Sold</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.total_sold?.toLocaleString() || 0}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">This Month</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.sold_this_month?.toLocaleString() || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Avg Days on Market</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.avg_days_on_market?.toFixed(0) || 0}</p>
            </div>
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">DLD Enriched</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.enrichment_percentage?.toFixed(0) || 0}%</p>
              <p className="text-xs text-gray-500 mt-1">{stats?.enriched_count || 0} properties</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 border border-gray-100">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.enrichedOnly}
              onChange={(e) => {
                setFilters({ ...filters, enrichedOnly: e.target.checked });
                setPage(1);
              }}
              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            />
            <span className="text-sm text-gray-700">Show only DLD enriched</span>
          </label>
          <div className="text-sm text-gray-500">
            Showing {properties.length} of {total} sold properties
          </div>
        </div>
      </div>

      {/* Properties Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Property</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Location</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-600">Developer</th>
                <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Beds</th>
                <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Listed Price</th>
                <th className="text-right py-4 px-6 text-sm font-semibold text-gray-600">Sold Price</th>
                <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">Sold Date</th>
                <th className="text-center py-4 px-6 text-sm font-semibold text-gray-600">DLD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {properties.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    No sold properties found
                  </td>
                </tr>
              ) : (
                properties.map((prop) => (
                  <tr key={prop.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-medium text-gray-900">{prop.building_name || prop.project_name || 'Unknown'}</div>
                      {prop.area_sqft && (
                        <div className="text-sm text-gray-500">{prop.area_sqft.toLocaleString()} sqft</div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-gray-600">{prop.location || '—'}</td>
                    <td className="py-4 px-6 text-gray-600">{prop.developer || '—'}</td>
                    <td className="py-4 px-6 text-center text-gray-600">{prop.bedrooms || '—'}</td>
                    <td className="py-4 px-6 text-right text-gray-600">{formatPrice(prop.price_aed)}</td>
                    <td className="py-4 px-6 text-right">
                      {prop.sold_price_aed ? (
                        <span className="font-semibold text-green-600">{formatPrice(prop.sold_price_aed)}</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-center text-gray-600">
                      {formatDate(prop.sold_date || prop.marked_sold_at)}
                    </td>
                    <td className="py-4 px-6 text-center">
                      {prop.dld_transaction_id ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
            <div className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
