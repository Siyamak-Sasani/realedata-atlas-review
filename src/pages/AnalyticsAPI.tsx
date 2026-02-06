import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { getToken } from '../utils/auth';
import {
  Loader2,
  BarChart3,
  TrendingUp,
  Clock,
  Building2,
  Home,
  DollarSign,
  Rocket,
  Calendar,
  GitCompare,
  Trophy,
  Play,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';

interface EndpointInfo {
  path: string;
  method: string;
  description: string;
  params: string[];
  icon: React.ReactNode;
  color: string;
}

interface SampleResponse {
  endpoint: string;
  data: Record<string, unknown> | null;
  loading: boolean;
  error: string | null;
}

const endpoints: EndpointInfo[] = [
  {
    path: '/api/v1/analytics/price-per-sqft',
    method: 'GET',
    description: 'Price per sqft analysis by area, developer, or bedrooms. Identifies undervalued properties.',
    params: ['group_by (area|developer|bedrooms)', 'min_sqft'],
    icon: <DollarSign className="w-5 h-5" />,
    color: 'bg-blue-500'
  },
  {
    path: '/api/v1/analytics/roi-ranking',
    method: 'GET',
    description: 'Best ROI areas ranked by price appreciation over time.',
    params: ['months (3|6|12)', 'limit'],
    icon: <TrendingUp className="w-5 h-5" />,
    color: 'bg-green-500'
  },
  {
    path: '/api/v1/analytics/days-on-market',
    method: 'GET',
    description: 'Days on market analysis. Identifies fast-selling vs slow areas.',
    params: ['group_by (area|developer|price_range)'],
    icon: <Clock className="w-5 h-5" />,
    color: 'bg-amber-500'
  },
  {
    path: '/api/v1/analytics/developer-market-share',
    method: 'GET',
    description: 'Developer market share analysis including inventory %, sales %, and avg prices.',
    params: ['limit'],
    icon: <Building2 className="w-5 h-5" />,
    color: 'bg-purple-500'
  },
  {
    path: '/api/v1/analytics/unit-type-demand',
    method: 'GET',
    description: 'Unit type demand analysis by bedroom count with sales velocity.',
    params: [],
    icon: <Home className="w-5 h-5" />,
    color: 'bg-pink-500'
  },
  {
    path: '/api/v1/analytics/price-distribution',
    method: 'GET',
    description: 'Properties by price bracket with optional area/developer filter.',
    params: ['area', 'developer'],
    icon: <BarChart3 className="w-5 h-5" />,
    color: 'bg-indigo-500'
  },
  {
    path: '/api/v1/analytics/new-launches',
    method: 'GET',
    description: 'New launches pipeline showing recently added properties.',
    params: ['days (7|30|90)'],
    icon: <Rocket className="w-5 h-5" />,
    color: 'bg-red-500'
  },
  {
    path: '/api/v1/analytics/inventory-age',
    method: 'GET',
    description: 'Inventory age analysis with stale inventory alerts.',
    params: [],
    icon: <Calendar className="w-5 h-5" />,
    color: 'bg-orange-500'
  },
  {
    path: '/api/v1/analytics/compare-areas',
    method: 'GET',
    description: 'Side-by-side area comparison tool.',
    params: ['areas (comma-separated, 2-5 areas)'],
    icon: <GitCompare className="w-5 h-5" />,
    color: 'bg-teal-500'
  },
  {
    path: '/api/v1/analytics/investment-scores',
    method: 'GET',
    description: 'Top properties by Atlas investment score.',
    params: ['area', 'developer', 'min_price', 'max_price', 'bedrooms', 'limit'],
    icon: <Trophy className="w-5 h-5" />,
    color: 'bg-yellow-500'
  }
];

export default function AnalyticsAPI() {
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>(null);
  const [sampleResponses, setSampleResponses] = useState<Record<string, SampleResponse>>({});
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [cacheInfo, setCacheInfo] = useState<Record<string, unknown> | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    loadEndpointsList();
  }, []);

  const loadEndpointsList = async () => {
    try {
      const token = getToken();
      const response = await axios.get('/api/v1/analytics/endpoints', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.cache_info) {
        setCacheInfo(response.data.cache_info);
      }
    } catch (error) {
      console.error('Failed to load endpoints list:', error);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchSampleResponse = async (endpoint: EndpointInfo) => {
    const key = endpoint.path;

    setSampleResponses(prev => ({
      ...prev,
      [key]: { endpoint: key, data: null, loading: true, error: null }
    }));

    try {
      const token = getToken();
      let url = endpoint.path;

      // Add default params for certain endpoints
      if (endpoint.path.includes('compare-areas')) {
        url += '?areas=Dubai Marina,JVC,Downtown Dubai';
      } else if (endpoint.path.includes('roi-ranking')) {
        url += '?months=6&limit=10';
      } else if (endpoint.path.includes('new-launches')) {
        url += '?days=30';
      } else if (endpoint.path.includes('investment-scores')) {
        url += '?limit=10';
      }

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setSampleResponses(prev => ({
        ...prev,
        [key]: { endpoint: key, data: response.data, loading: false, error: null }
      }));

      toast.success(`Loaded sample from ${endpoint.path.split('/').pop()}`);
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { detail?: string } }; message?: string };
      const errorMsg = axiosError.response?.data?.detail || axiosError.message || 'Request failed';

      setSampleResponses(prev => ({
        ...prev,
        [key]: { endpoint: key, data: null, loading: false, error: errorMsg }
      }));

      toast.error(errorMsg);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(text);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const toggleEndpoint = (path: string) => {
    setExpandedEndpoint(expandedEndpoint === path ? null : path);
  };

  const formatJson = (data: unknown) => {
    return JSON.stringify(data, null, 2);
  };

  if (loadingList) {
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
          <span className="text-gray-900 font-medium">Analytics API</span>
        </div>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics API</h1>
            <p className="text-gray-600 mt-1">10 high-value analytics endpoints for market intelligence</p>
          </div>
          <div className="flex items-center gap-4">
            {cacheInfo && (
              <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-lg border border-gray-200">
                Cache TTL: {String(cacheInfo.default_ttl_seconds)}s (default)
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="text-2xl font-bold text-indigo-600">{endpoints.length}</div>
          <div className="text-sm text-gray-500">Total Endpoints</div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="text-2xl font-bold text-green-600">GET</div>
          <div className="text-sm text-gray-500">All Methods</div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="text-2xl font-bold text-amber-600">5-15min</div>
          <div className="text-sm text-gray-500">Cache Duration</div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="text-2xl font-bold text-purple-600">JWT</div>
          <div className="text-sm text-gray-500">Authentication</div>
        </div>
      </div>

      {/* Endpoints List */}
      <div className="space-y-4">
        {endpoints.map((endpoint) => {
          const isExpanded = expandedEndpoint === endpoint.path;
          const sampleResponse = sampleResponses[endpoint.path];

          return (
            <div
              key={endpoint.path}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              {/* Endpoint Header */}
              <div
                className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleEndpoint(endpoint.path)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 ${endpoint.color} rounded-lg flex items-center justify-center text-white`}>
                      {endpoint.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-green-100 text-green-700 rounded">
                          {endpoint.method}
                        </span>
                        <code className="text-sm font-mono text-gray-800">{endpoint.path}</code>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(endpoint.path);
                          }}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          {copiedPath === endpoint.path ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4 text-gray-400" />
                          )}
                        </button>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{endpoint.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchSampleResponse(endpoint);
                      }}
                      disabled={sampleResponse?.loading}
                      className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                    >
                      {sampleResponse?.loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      Try it
                    </button>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="border-t border-gray-200 p-4 bg-gray-50">
                  {/* Parameters */}
                  {endpoint.params.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Parameters</h4>
                      <div className="flex flex-wrap gap-2">
                        {endpoint.params.map((param, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-white border border-gray-300 rounded text-xs font-mono text-gray-600"
                          >
                            {param}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sample Response */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-gray-700">Sample Response</h4>
                      {sampleResponse?.data && (
                        <button
                          onClick={() => copyToClipboard(formatJson(sampleResponse.data))}
                          className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Copy JSON
                        </button>
                      )}
                    </div>

                    {sampleResponse?.loading && (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                      </div>
                    )}

                    {sampleResponse?.error && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                        Error: {sampleResponse.error}
                      </div>
                    )}

                    {sampleResponse?.data && (
                      <pre className="p-4 bg-gray-900 text-gray-100 rounded-lg overflow-x-auto text-xs font-mono max-h-96">
                        {formatJson(sampleResponse.data)}
                      </pre>
                    )}

                    {!sampleResponse && (
                      <div className="p-4 bg-gray-100 rounded-lg text-sm text-gray-500 text-center">
                        Click "Try it" to fetch a sample response
                      </div>
                    )}
                  </div>

                  {/* Example Usage */}
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Example cURL</h4>
                    <pre className="p-3 bg-gray-800 text-green-400 rounded-lg overflow-x-auto text-xs font-mono">
{`curl -X GET "${window.location.origin}${endpoint.path}" \\
  -H "Authorization: Bearer YOUR_TOKEN"`}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Reference */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Reference</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Authentication</h4>
            <pre className="p-3 bg-gray-100 rounded-lg text-xs font-mono">
{`Authorization: Bearer <jwt_token>

# Get token via login:
POST /api/v1/admin/login
{"password": "your_password"}`}
            </pre>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Rate Limits</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• 60 requests/minute per endpoint</li>
              <li>• Responses cached for 5-15 minutes</li>
              <li>• JWT tokens expire after 24 hours</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
