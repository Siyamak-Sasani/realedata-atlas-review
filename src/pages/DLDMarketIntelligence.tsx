import { useState, useEffect } from 'react';
import { Building2, TrendingUp, DollarSign, Home, BarChart3, RefreshCw, CheckCircle, AlertCircle, Play, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface EnrichmentStats {
  total_properties: number;
  enriched_count: number;
  verified_count: number;
  enrichment_percentage: number;
  verification_percentage: number;
  average_quality_score: number;
}

interface RecentEnrichment {
  id: number;
  title: string;
  enriched_at: string;
  quality_score: number;
  verified: boolean;
}

interface MarketStats {
  area: string;
  period_days: number;
  total_transactions: number;
  avg_transaction_price: number;
  total_rentals: number;
  avg_rental_price: number;
  confidence: string;
}

export default function DLDMarketIntelligence() {
  const [stats, setStats] = useState<EnrichmentStats | null>(null);
  const [recentEnrichments, setRecentEnrichments] = useState<RecentEnrichment[]>([]);
  const [marketStatsArea, setMarketStatsArea] = useState('Dubai Marina');
  const [marketStats, setMarketStats] = useState<MarketStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [enriching, setEnriching] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [loadingMarketStats, setLoadingMarketStats] = useState(false);
  const [fetchingDLD, setFetchingDLD] = useState(false);

  useEffect(() => {
    loadEnrichmentStatus();
  }, []);

  const loadEnrichmentStatus = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/dubai-pulse/enrich/status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load enrichment status');
      }

      const data = await response.json();
      setStats(data.statistics);
      setRecentEnrichments(data.recent_enrichments || []);
    } catch (error) {
      console.error('Error loading enrichment status:', error);
      toast.error('Failed to load DLD statistics');
    } finally {
      setLoading(false);
    }
  };

  const loadMarketStats = async () => {
    const area = marketStatsArea.trim();
    if (!area) {
      toast.error('Please enter an area name');
      return;
    }

    setLoadingMarketStats(true);
    setMarketStats(null); // Clear previous results

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to access market statistics');
        return;
      }

      const response = await fetch(
        `/api/v1/dubai-pulse/market-stats/${encodeURIComponent(area)}?days=30`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.detail || `Server error: ${response.status}`;
        throw new Error(errorMsg);
      }

      const data = await response.json();

      // Handle the response - it may have different structure
      const stats: MarketStats = {
        area: data.area || area,
        period_days: data.period_days || 30,
        total_transactions: data.total_transactions || data.statistics?.total_transactions || 0,
        avg_transaction_price: data.avg_transaction_price || data.statistics?.avg_transaction_price || 0,
        total_rentals: data.total_rentals || data.statistics?.total_rentals || 0,
        avg_rental_price: data.avg_rental_price || data.statistics?.avg_rental_price || 0,
        confidence: data.confidence || data.statistics?.confidence || 'medium'
      };

      setMarketStats(stats);
      toast.success(`Market statistics loaded for ${area}`);
    } catch (error) {
      console.error('Error loading market stats:', error);
      const message = error instanceof Error ? error.message : 'Failed to load market statistics';
      toast.error(message);
    } finally {
      setLoadingMarketStats(false);
    }
  };

  const startEnrichmentJob = async () => {
    if (!confirm('This will enrich all unenriched properties with DLD data. This may take several minutes. Continue?')) {
      return;
    }

    try {
      setEnriching(true);
      const token = localStorage.getItem('token');

      toast.loading('Starting DLD enrichment job...', { id: 'enrichment' });

      const response = await fetch('/api/v1/dubai-pulse/enrich/all-properties', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          batch_size: 50,
          max_properties: null,
          skip_recent: true,
          recent_threshold_hours: 24
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Enrichment job failed');
      }

      const result = await response.json();

      toast.success(
        `Enrichment completed! Successful: ${result.stats.successful}, Failed: ${result.stats.failed}`,
        { id: 'enrichment', duration: 5000 }
      );

      // Reload stats
      await loadEnrichmentStatus();
    } catch (error) {
      console.error('Error starting enrichment:', error);
      toast.error(`Enrichment failed: ${error instanceof Error ? error.message : 'Unknown error'}`, { id: 'enrichment' });
    } finally {
      setEnriching(false);
    }
  };

  const startPropertyScraping = async () => {
    if (!confirm('This will scrape properties from 14 top UAE developers (Emaar, DAMAC, Sobha, etc.). This may take 5-15 minutes. Continue?')) {
      return;
    }

    try {
      setScraping(true);
      const token = localStorage.getItem('token');

      toast.loading('Starting property scraping job...', { id: 'scraping' });

      const response = await fetch('/api/v1/dubai-pulse/scraper/trigger', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Scraping job failed');
      }

      const result = await response.json();

      toast.success(
        `Property scraping started! ${result.message}`,
        { id: 'scraping', duration: 5000 }
      );

      // Reload stats after a delay
      setTimeout(() => {
        loadEnrichmentStatus();
      }, 3000);
    } catch (error) {
      console.error('Error starting scraping:', error);
      toast.error(`Scraping failed: ${error instanceof Error ? error.message : 'Unknown error'}`, { id: 'scraping' });
    } finally {
      setScraping(false);
    }
  };

  const fetchPropertiesFromDLD = async () => {
    if (!confirm('This will fetch up to 500 properties directly from Dubai Land Department (DLD) API. Properties will be intelligently merged with existing listings. Continue?')) {
      return;
    }

    try {
      setFetchingDLD(true);
      const token = localStorage.getItem('token');

      toast.loading('Fetching properties from DLD API...', { id: 'dld-fetch' });

      const response = await fetch('/api/v1/dubai-pulse/units/enrich-all?max_units=500&only_offplan=true', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'DLD fetch failed');
      }

      const result = await response.json();

      toast.success(
        `DLD fetch completed! ${result.units_saved} properties processed in ${result.duration_seconds}s`,
        { id: 'dld-fetch', duration: 5000 }
      );

      // Reload stats
      await loadEnrichmentStatus();
    } catch (error) {
      console.error('Error fetching from DLD:', error);
      toast.error(`DLD fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`, { id: 'dld-fetch' });
    } finally {
      setFetchingDLD(false);
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-AE').format(num);
  };

  const formatCurrency = (num: number) => {
    return `AED ${new Intl.NumberFormat('en-AE', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader className="animate-spin h-12 w-12 mx-auto text-blue-600" />
          <p className="mt-4 text-gray-600">Loading DLD Market Intelligence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Building2 className="text-blue-600" size={32} />
            DLD Market Intelligence
          </h1>
          <button
            onClick={loadEnrichmentStatus}
            className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
        <p className="text-gray-600">
          Official Dubai Land Department data integration and property enrichment
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Total Properties */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <Home className="text-gray-400" size={24} />
            <span className="text-2xl font-bold text-gray-900">
              {stats ? formatNumber(stats.total_properties) : '0'}
            </span>
          </div>
          <h3 className="text-gray-600 font-medium">Total Properties</h3>
        </div>

        {/* DLD Enriched */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="text-blue-500" size={24} />
            <span className="text-2xl font-bold text-blue-600">
              {stats ? formatNumber(stats.enriched_count) : '0'}
            </span>
          </div>
          <h3 className="text-gray-600 font-medium">DLD Enriched</h3>
          <p className="text-sm text-gray-500 mt-1">
            {stats ? stats.enrichment_percentage.toFixed(1) : '0'}% of total
          </p>
        </div>

        {/* DLD Verified */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle className="text-green-500" size={24} />
            <span className="text-2xl font-bold text-green-600">
              {stats ? formatNumber(stats.verified_count) : '0'}
            </span>
          </div>
          <h3 className="text-gray-600 font-medium">DLD Verified</h3>
          <p className="text-sm text-gray-500 mt-1">
            {stats ? stats.verification_percentage.toFixed(1) : '0'}% of total
          </p>
        </div>

        {/* Average Quality */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <BarChart3 className="text-purple-500" size={24} />
            <span className="text-2xl font-bold text-purple-600">
              {stats ? stats.average_quality_score.toFixed(0) : '0'}
            </span>
          </div>
          <h3 className="text-gray-600 font-medium">Avg Quality Score</h3>
          <p className="text-sm text-gray-500 mt-1">Out of 100</p>
        </div>

        {/* Enrichment Action Card */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white md:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">Property Enrichment</h3>
              <p className="text-blue-100 mb-4">
                Enrich your properties with official DLD data, market valuations, and comparable sales
              </p>
              <button
                onClick={startEnrichmentJob}
                disabled={enriching}
                className="flex items-center gap-2 bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-blue-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {enriching ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Enriching...
                  </>
                ) : (
                  <>
                    <Play size={20} />
                    Start Enrichment Job
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Property Scraping Action Card */}
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">Property Scraping</h3>
              <p className="text-green-100 mb-4">
                Fetch fresh properties from UAE developer websites (Emaar, DAMAC, Sobha, etc.)
              </p>
              <button
                onClick={startPropertyScraping}
                disabled={scraping}
                className="flex items-center gap-2 bg-white text-green-600 px-6 py-3 rounded-lg font-medium hover:bg-green-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {scraping ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Scraping...
                  </>
                ) : (
                  <>
                    <Play size={20} />
                    Fetch New Properties
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* DLD API Fetch Action Card */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">DLD API Fetch</h3>
              <p className="text-purple-100 mb-4">
                Get official properties directly from Dubai Land Department API with intelligent merge
              </p>
              <button
                onClick={fetchPropertiesFromDLD}
                disabled={fetchingDLD}
                className="flex items-center gap-2 bg-white text-purple-600 px-6 py-3 rounded-lg font-medium hover:bg-purple-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {fetchingDLD ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Fetching from DLD...
                  </>
                ) : (
                  <>
                    <Building2 size={20} />
                    Fetch from DLD API
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Market Statistics */}
      <div className="bg-white rounded-lg shadow mb-8 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <BarChart3 size={24} />
          Area Market Statistics
        </h2>

        <div className="flex gap-4 mb-6">
          <input
            type="text"
            value={marketStatsArea}
            onChange={(e) => setMarketStatsArea(e.target.value)}
            placeholder="Enter area name (e.g., Dubai Marina)"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="button"
            onClick={loadMarketStats}
            disabled={loadingMarketStats}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loadingMarketStats ? (
              <>
                <Loader className="animate-spin" size={20} />
                Loading...
              </>
            ) : (
              <>
                <BarChart3 size={18} />
                Load Statistics
              </>
            )}
          </button>
        </div>

        {marketStats ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="text-green-600" size={20} />
                <h3 className="font-semibold text-gray-700">Sales Transactions</h3>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">
                {formatNumber(marketStats.total_transactions)}
              </p>
              <p className="text-sm text-gray-600">
                Last {marketStats.period_days} days
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="text-blue-600" size={20} />
                <h3 className="font-semibold text-gray-700">Avg Sale Price</h3>
              </div>
              <p className="text-3xl font-bold text-blue-600 mb-1">
                {formatCurrency(marketStats.avg_transaction_price)}
              </p>
              <p className="text-sm text-gray-600">
                Per transaction
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Home className="text-purple-600" size={20} />
                <h3 className="font-semibold text-gray-700">Rental Contracts</h3>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">
                {formatNumber(marketStats.total_rentals)}
              </p>
              <p className="text-sm text-gray-600">
                Last {marketStats.period_days} days
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="text-orange-600" size={20} />
                <h3 className="font-semibold text-gray-700">Avg Rental Price</h3>
              </div>
              <p className="text-3xl font-bold text-orange-600 mb-1">
                {formatCurrency(marketStats.avg_rental_price)}
              </p>
              <p className="text-sm text-gray-600">
                Per contract
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <BarChart3 size={48} className="mx-auto mb-2 text-gray-300" />
            <p>Enter an area name and click "Load Statistics" to view market data</p>
            <p className="text-sm mt-1">e.g., Dubai Marina, Palm Jumeirah, Downtown Dubai</p>
          </div>
        )}
      </div>

      {/* Recent Enrichments */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Enrichments</h2>

        {recentEnrichments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <AlertCircle size={48} className="mx-auto mb-2 text-gray-400" />
            <p>No enriched properties yet</p>
            <p className="text-sm">Click "Start Enrichment Job" to begin</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentEnrichments.map((enrichment) => (
              <div
                key={enrichment.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{enrichment.title}</h3>
                  <p className="text-sm text-gray-500">
                    Enriched: {new Date(enrichment.enriched_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-700">Quality Score</p>
                    <p className="text-lg font-bold text-purple-600">{enrichment.quality_score}</p>
                  </div>
                  {enrichment.verified && (
                    <CheckCircle className="text-green-500" size={24} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
