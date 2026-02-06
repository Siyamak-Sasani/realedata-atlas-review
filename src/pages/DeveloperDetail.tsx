import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';
import { CompanyProfileManager } from '../components/CompanyProfileManager';
import { DeveloperDetailsModal } from '../components/DeveloperDetailsModal';
import { getToken } from '../utils/auth';

interface Developer {
  id: number;
  name: string;
  tier: number;
  category: string;
  contact: string;
  company: string;
  total_properties: number;
  active: number;
}

interface DeveloperStats {
  total_projects: number;
  off_plan_projects: number;
  ready_projects: number;
  under_construction_projects: number;
  completed_projects: number;
  total_units: number;
  available_units: number;
  total_listings: number;
  avg_price: number;
  min_price: number;
  max_price: number;
}

interface Project {
  id: number;
  name: string;
  location: string;
  status: string;
  price_start_aed: number;
  price_end_aed?: number;
  property_types: string[];
  golden_visa_eligible: boolean;
  handover_date?: string;
  total_units?: number;
  available_units?: number;
  hero_image_url?: string;
  description?: string;
}

interface PerformanceData {
  metrics: {
    total_projects: number;
    offplan_projects: number;
    ready_projects: number;
    total_listings: number;
    active_listings: number;
    sold_listings: number;
    conversion_rate: number;
    avg_price: number;
    total_inventory_value: number;
    avg_dom: number;
  };
  activity_timeline: Array<{date: string; count: number}>;
  price_by_type: Array<{type: string; count: number; avg_price: number; min_price: number; max_price: number}>;
  top_projects: Array<{id: number; name: string; status: string; location: string; total_units: number; available_units: number; avg_price: number}>;
  locations: Array<{location: string; count: number; avg_price: number}>;
}

function DeveloperDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [developer, setDeveloper] = useState<Developer | null>(null);
  const [stats, setStats] = useState<DeveloperStats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileManager, setShowProfileManager] = useState(false);
  const [showDeveloperDetails, setShowDeveloperDetails] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    tier: 1,
    category: '',
    contact: '',
    company: '',
    active: true
  });

  useEffect(() => {
    loadDeveloperData();
  }, [id]);

  useEffect(() => {
    if (developer) {
      setEditForm({
        name: developer.name,
        tier: developer.tier,
        category: developer.category,
        contact: developer.contact || '',
        company: developer.company || developer.name,
        active: developer.active === 1
      });
    }
  }, [developer]);

  const loadDeveloperData = async () => {
    try {
      setLoading(true);
      const token = getToken();

      // Fetch developer details (required)
      const devResponse = await fetch(`/api/v1/developers/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const devData = await devResponse.json();
      console.log('Developer loaded:', devData.name);
      setDeveloper(devData);

      // Fetch stats (gracefully handle errors)
      try {
        const statsResponse = await fetch(`/api/v1/developers/${id}/stats`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          console.log('Stats:', statsData);
          setStats(statsData);
        }
      } catch (error) {
        console.warn('Stats not available:', error);
      }

      // Fetch projects (gracefully handle errors)
      try {
        const projectsResponse = await fetch(`/api/v1/developers/${id}/projects`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (projectsResponse.ok) {
          const projectsData = await projectsResponse.json();
          console.log('Projects:', Array.isArray(projectsData) ? projectsData.length : 0);
          setProjects(Array.isArray(projectsData) ? projectsData : []);
        }
      } catch (error) {
        console.warn('Projects not available:', error);
      }

      // Fetch performance (gracefully handle errors)
      try {
        const performanceResponse = await fetch(`/api/v1/analytics/developers/${id}/performance?days=90`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (performanceResponse.ok) {
          const performanceData = await performanceResponse.json();
          setPerformance(performanceData);
        }
      } catch (error) {
        console.warn('Performance data not available:', error);
      }
    } catch (error) {
      console.error('Error loading developer data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: number) => {
    switch (tier) {
      case 1: return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 2: return 'bg-gray-100 text-gray-800 border-gray-300';
      case 3: return 'bg-orange-100 text-orange-800 border-orange-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'off-plan': 'bg-yellow-100 text-yellow-800',
      'under-construction': 'bg-blue-100 text-blue-800',
      'ready': 'bg-green-100 text-green-800',
      'completed': 'bg-gray-100 text-gray-800'
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      'off-plan': '🟡 Off-Plan',
      'under-construction': '🔵 Under Construction',
      'ready': '🟢 Ready',
      'completed': '⚪ Completed'
    };
    return labels[status as keyof typeof labels] || status;
  };

  const formatPrice = (price: number) => {
    if (!price) return 'N/A';
    return `AED ${(price / 1000000).toFixed(2)}M`;
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = getToken();
      const formData = new FormData();
      formData.append('name', editForm.name);
      formData.append('tier', editForm.tier.toString());
      formData.append('category', editForm.category);
      formData.append('contact', editForm.contact);
      formData.append('company', editForm.company);
      formData.append('active', editForm.active ? '1' : '0');
      formData.append('trust_score', '8'); // Default value
      
      const response = await fetch(`/api/v1/developers/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        toast.success('Developer updated successfully!');
        setShowEditModal(false);
        loadDeveloperData();
      } else {
        const error = await response.json();
        toast.error(`Update failed: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Update failed. Please try again.');
    }
  };

  const filteredProjects = projects.filter(p => {
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchesSearch = searchQuery === '' || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading developer details...</div>
      </div>
    );
  }

  if (!developer) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-red-600">Developer not found</div>
      </div>
    );
  }

  return (
    <>
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
        <Link to="/" className="hover:text-blue-600">Admin</Link>
        <span>›</span>
        <Link to="/developers" className="hover:text-blue-600">Developers</Link>
        <span>›</span>
        <span className="text-gray-900 font-medium">{developer.name}</span>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex justify-between items-start">
          <div className="flex gap-6">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-600 to-blue-800 rounded-full flex items-center justify-center text-white text-3xl font-bold">
              {developer.name.charAt(0)}
            </div>
            
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{developer.name}</h1>
              <div className="flex gap-3 mb-3">
                <span className={`px-3 py-1 text-sm font-medium rounded border ${getTierColor(developer.tier)}`}>
                  Tier {developer.tier}
                </span>
                <span className="px-3 py-1 text-sm font-medium rounded bg-purple-100 text-purple-800">
                  {developer.category}
                </span>
                {developer.active ? (
                  <span className="px-3 py-1 text-sm font-medium rounded bg-green-100 text-green-800">
                    🟢 Active
                  </span>
                ) : (
                  <span className="px-3 py-1 text-sm font-medium rounded bg-gray-100 text-gray-600">
                    ⚪ Inactive
                  </span>
                )}
              </div>
              
              {developer.contact && (
                <div className="text-gray-600 text-sm">
                  📱 {developer.contact}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowDeveloperDetails(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold shadow-md hover:shadow-lg transition-all"
            >
              Developer Details (AI)
            </button>
            <button
              onClick={() => setShowEditModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Edit Developer
            </button>
            <button
              onClick={() => setShowProfileManager(true)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Manage Company Profile
            </button>
            <button
              onClick={() => navigate('/analytics')}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              View Analytics
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Company Information</h2>
          <div className="space-y-3">
            <div>
              <div className="text-sm font-medium text-gray-600">Company Name</div>
              <div className="text-lg text-gray-900">{developer.company || developer.name}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-600">Total Projects</div>
              <div className="text-2xl font-bold text-blue-600">{stats?.total_projects || 0}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-600">Total Properties</div>
              <div className="text-2xl font-bold text-blue-600">{developer.total_properties}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-600">Specialization</div>
              <div className="text-gray-900">{developer.tier === 1 ? 'Luxury Premium' : developer.tier === 2 ? 'Mid-Market' : 'Affordable Housing'}</div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-4">
            <div className="text-sm font-medium text-blue-800">Project Status</div>
            <div className="text-xs text-blue-700 mt-2 space-y-1">
              <div>Off-Plan: {stats?.off_plan_projects || 0}</div>
              <div>Ready: {stats?.ready_projects || 0}</div>
              <div>Under Construction: {stats?.under_construction_projects || 0}</div>
              <div>Completed: {stats?.completed_projects || 0}</div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-4">
            <div className="text-sm font-medium text-green-800">Average Price</div>
            <div className="text-2xl font-bold text-green-900">{formatPrice(stats?.avg_price || 0)}</div>
            <div className="text-xs text-green-700 mt-1">
              Range: {formatPrice(stats?.min_price || 0)} - {formatPrice(stats?.max_price || 0)}
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-4">
            <div className="text-sm font-medium text-purple-800">Total Projects</div>
            <div className="text-3xl font-bold text-purple-900">{stats?.total_projects || 0}</div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Section */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-xl mb-3">📤 Property Import & Export</h3>
        <p className="text-sm text-gray-700 mb-4">
          Import properties with intelligent column mapping or export existing data
        </p>
        
        <div className="flex gap-3">
          <Link
            to={`/developers/${id}/upload`}
            className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-center font-semibold shadow-md hover:shadow-lg transition-all"
          >
            🧠 Import Properties (Smart Mapper)
          </Link>
          
          <a
            href={`/api/v1/developers/${id}/export`}
            download
            className="px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 whitespace-nowrap font-semibold shadow-md hover:shadow-lg transition-all"
          >
            📤 Export CSV
          </a>
        </div>
        
        <div className="mt-4 p-3 bg-white rounded border border-blue-200">
          <h4 className="font-medium text-sm mb-2">💡 Smart Features</h4>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• AI-powered column detection and mapping</li>
            <li>• Automatic data transformation (parse bedrooms, prices, etc.)</li>
            <li>• Save mapping templates for reuse</li>
            <li>• Duplicate detection and project auto-assignment</li>
          </ul>
        </div>
      </div>

      {/* Performance Analytics Section */}
      {performance && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">📊 Performance Analytics (Last 90 Days)</h2>
          
          {/* Performance Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
              <div className="text-xs font-medium text-blue-600 uppercase">Total Listings</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">{performance.metrics.total_listings.toLocaleString()}</div>
              <div className="text-xs text-blue-700 mt-1">{performance.metrics.active_listings} active</div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
              <div className="text-xs font-medium text-green-600 uppercase">Sold Units</div>
              <div className="text-2xl font-bold text-green-900 mt-1">{performance.metrics.sold_listings.toLocaleString()}</div>
              <div className="text-xs text-green-700 mt-1">{performance.metrics.conversion_rate.toFixed(1)}% conversion</div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
              <div className="text-xs font-medium text-purple-600 uppercase">Inventory Value</div>
              <div className="text-2xl font-bold text-purple-900 mt-1">{formatPrice(performance.metrics.total_inventory_value)}</div>
              <div className="text-xs text-purple-700 mt-1">Total active</div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4">
              <div className="text-xs font-medium text-orange-600 uppercase">Avg DOM</div>
              <div className="text-2xl font-bold text-orange-900 mt-1">{performance.metrics.avg_dom.toFixed(0)} days</div>
              <div className="text-xs text-orange-700 mt-1">Days on market</div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4">
              <div className="text-xs font-medium text-indigo-600 uppercase">Avg Price</div>
              <div className="text-2xl font-bold text-indigo-900 mt-1">{formatPrice(performance.metrics.avg_price)}</div>
              <div className="text-xs text-indigo-700 mt-1">Per unit</div>
            </div>
          </div>

          {/* Price by Property Type */}
          {performance.price_by_type.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-3">Price Distribution by Property Type</h3>
              <div className="grid grid-cols-2 gap-4">
                {performance.price_by_type.slice(0, 6).map((type, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-medium text-gray-900">{type.type}</div>
                      <div className="text-sm text-gray-600">{type.count} units</div>
                    </div>
                    <div className="text-lg font-bold text-blue-600">{formatPrice(type.avg_price)}</div>
                    <div className="text-xs text-gray-600 mt-1">
                      Range: {formatPrice(type.min_price)} - {formatPrice(type.max_price)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Projects */}
          {performance.top_projects.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-3">Top Projects by Units</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Project</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Units</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Available</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Avg Price</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {performance.top_projects.slice(0, 5).map((project) => (
                      <tr key={project.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 text-sm font-medium text-gray-900">{project.name}</td>
                        <td className="px-4 py-2 text-sm text-gray-600">{project.location}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            project.status === 'Off Plan' ? 'bg-yellow-100 text-yellow-800' :
                            project.status === 'Ready' ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {project.status}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-sm font-medium text-gray-900">{project.total_units}</td>
                        <td className="px-4 py-2 text-sm text-green-600">{project.available_units}</td>
                        <td className="px-4 py-2 text-sm font-medium text-gray-900">{formatPrice(project.avg_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Location Distribution */}
          {performance.locations.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">Distribution by Location</h3>
              <div className="grid grid-cols-3 gap-3">
                {performance.locations.slice(0, 6).map((loc, idx) => (
                  <div key={idx} className="bg-gray-50 rounded p-3 border border-gray-200">
                    <div className="font-medium text-gray-900 text-sm">{loc.location}</div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-xs text-gray-600">{loc.count} units</span>
                      <span className="text-sm font-bold text-blue-600">{formatPrice(loc.avg_price)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        {/* Search Box */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search projects by name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <h2 className="text-2xl font-bold text-gray-900">All Projects ({filteredProjects.length})</h2>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button 
              onClick={() => setFilterStatus('all')}
              className={`px-3 sm:px-4 py-2 rounded text-sm ${filterStatus === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              All
            </button>
            <button 
              onClick={() => setFilterStatus('off-plan')}
              className={`px-3 sm:px-4 py-2 rounded text-sm ${filterStatus === 'off-plan' ? 'bg-yellow-600 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Off-Plan
            </button>
            <button 
              onClick={() => setFilterStatus('ready')}
              className={`px-3 sm:px-4 py-2 rounded text-sm ${filterStatus === 'ready' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Ready
            </button>
            <button 
              onClick={() => setFilterStatus('under-construction')}
              className={`px-3 sm:px-4 py-2 rounded text-sm ${filterStatus === 'under-construction' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Under Construction
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <div 
              key={project.id}
              className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer"
            >
              {project.hero_image_url ? (
                <img 
                  src={project.hero_image_url} 
                  alt={project.name}
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="w-full h-40 bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                  <span className="text-white text-4xl">🏢</span>
                </div>
              )}
              
              <div className="p-4">
                <h3 className="font-bold text-lg text-gray-900 mb-2">{project.name}</h3>
                
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                    📍 {project.location}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded ${getStatusBadge(project.status)}`}>
                    {getStatusLabel(project.status)}
                  </span>
                </div>

                {project.property_types && project.property_types.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-1">Property Types:</p>
                    <div className="flex flex-wrap gap-1">
                      {project.property_types.map((type, idx) => (
                        <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <p className="text-xs text-gray-600">Starting from</p>
                  <p className="text-xl font-bold text-blue-600">
                    {project.price_start_aed ? `AED ${project.price_start_aed.toLocaleString()}` : 'N/A'}
                  </p>
                  {project.price_end_aed && (
                    <p className="text-xs text-gray-600">
                      Up to AED {project.price_end_aed.toLocaleString()}
                    </p>
                  )}
                </div>

                {project.golden_visa_eligible && (
                  <div className="mb-3">
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs">
                      ⭐ Golden Visa Eligible
                    </span>
                  </div>
                )}

                {project.handover_date && (
                  <p className="text-xs text-gray-600 mb-3">
                    Handover: {project.handover_date}
                  </p>
                )}

                {(project.total_units !== undefined || project.available_units !== undefined) && (
                  <div className="mb-3 p-2 bg-gray-50 rounded">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600">Total Units:</span>
                      <span className="text-sm font-bold text-gray-900">{project.total_units || 0}</span>
                    </div>
                    {project.available_units !== undefined && (
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-gray-600">Available:</span>
                        <span className="text-sm font-bold text-green-600">{project.available_units}</span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={() => {
                    if (project.id !== undefined && project.id !== null) {
                      navigate(`/developers/${id}/projects/${project.id}`);
                    } else {
                      console.error('Project ID is missing');
                    }
                  }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
                >
                  View Project Details
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No projects found for this filter
          </div>
        )}
      </div>
    </div>

    {/* Edit Developer Modal */}
    {showEditModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b">
            <h2 className="text-2xl font-bold text-gray-900">Edit Developer</h2>
          </div>
          
          <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Developer Name *
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tier *
              </label>
              <select
                value={editForm.tier}
                onChange={(e) => setEditForm({...editForm, tier: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value={1}>Tier 1 - Luxury Premium</option>
                <option value={2}>Tier 2 - Mid-Market</option>
                <option value={3}>Tier 3 - Affordable Housing</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <input
                type="text"
                value={editForm.category}
                onChange={(e) => setEditForm({...editForm, category: e.target.value})}
                placeholder="e.g., EXP Dubai, Residential Developer"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={editForm.company}
                onChange={(e) => setEditForm({...editForm, company: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Information
              </label>
              <input
                type="text"
                value={editForm.contact}
                onChange={(e) => setEditForm({...editForm, contact: e.target.value})}
                placeholder="Phone number or email"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                checked={editForm.active}
                onChange={(e) => setEditForm({...editForm, active: e.target.checked})}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              />
              <label htmlFor="active" className="text-sm font-medium text-gray-700">
                Active Developer
              </label>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Company Profile Manager Modal */}
    {showProfileManager && developer && (
      <CompanyProfileManager
        developerId={developer.id}
        developerName={developer.name}
        onClose={() => setShowProfileManager(false)}
        onSuccess={loadDeveloperData}
      />
    )}

    {/* Developer Details Modal (AI-Generated) */}
    {developer && (
      <DeveloperDetailsModal
        developerId={developer.id}
        developerName={developer.name}
        isOpen={showDeveloperDetails}
        onClose={() => setShowDeveloperDetails(false)}
      />
    )}
    </>
  );
}

export default DeveloperDetailPage;
