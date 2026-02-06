import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import LocationInsightsModal from '../components/LocationInsightsModal';
import { VideoDiscoveryModal } from '../components/VideoDiscoveryModal';
import { TravelPlannerModal } from '../components/TravelPlannerModal';
import { ProjectDetailsModal } from '../components/ProjectDetailsModal';
import { MapPin, Video, Plane } from 'lucide-react';

interface Project {
  id: number;
  name: string;
  location: string;
  status: string;
  price_start_aed: number;
  price_end_aed?: number;
  property_types: string[];
  amenities: string[];
  unique_features: string[];
  landmarks: string[];
  golden_visa_eligible: boolean;
  handover_date?: string;
  completion_date?: string;
  total_units?: number;
  available_units?: number;
  hero_image_url?: string;
  brochure_url?: string;
  video_url?: string;
  description?: string;
  map_embed_url?: string;
  map_latitude?: number;
  map_longitude?: number;
  admin_notes?: string;
}

interface Attachment {
  id: string;
  original_filename: string;
  file_type: string;
  file_category: string;
  file_size: number;
  created_at: string;
}

export default function ProjectDetail() {
  const { developerId, projectId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('units');
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showProjectDetails, setShowProjectDetails] = useState(false);

  useEffect(() => {
    loadProject();
    loadAttachments();
  }, [projectId]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await fetch(`/api/v1/admin/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        console.error('Unauthorized - redirecting to login');
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log('Loaded project:', data);
      setProject(data);
    } catch (error) {
      console.error('Error loading project:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAttachments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/projects/${projectId}/attachments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAttachments(data.attachments || []);
      }
    } catch (error) {
      console.error('Error loading attachments:', error);
    }
  };

  const handleFileUpload = async (file: File, category: string) => {
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('file_category', category);
      formData.append('developer', project?.name || '');
      
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/projects/${projectId}/attachments`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (response.ok) {
        toast.success('File uploaded successfully!');
        loadAttachments();
      } else {
        const error = await response.json();
        toast.error(`Upload failed: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!confirm('Delete this file?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/project-attachments/${attachmentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        toast.success('File deleted successfully!');
        loadAttachments();
      } else {
        toast.error('Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Delete failed. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-red-600">Project not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 -m-8">
      {/* Breadcrumb */}
      <div className="bg-white border-b px-8 py-4">
        <div className="text-sm text-gray-600">
          <Link to="/developers" className="hover:text-blue-600">Admin</Link>
          {' > '}
          <Link to="/developers" className="hover:text-blue-600">Developers</Link>
          {' > '}
          <Link to={`/developers/${developerId}`} className="hover:text-blue-600">
            Developer
          </Link>
          {' > '}
          <span className="text-gray-900 font-medium">{project.name}</span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="relative h-96 bg-gradient-to-br from-blue-600 to-blue-800">
        {project.hero_image_url ? (
          <img 
            src={project.hero_image_url} 
            alt={project.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center text-white">
              <h1 className="text-5xl font-bold mb-4">{project.name}</h1>
              <p className="text-xl">📍 {project.location}</p>
            </div>
          </div>
        )}
        
        {/* Overlay content */}
        <div className="absolute inset-0 bg-black bg-opacity-40 flex items-end">
          <div className="w-full px-8 py-8 text-white">
            <h1 className="text-5xl font-bold mb-2">{project.name}</h1>
            <p className="text-xl mb-4">📍 {project.location}</p>
            <div className="flex gap-3 items-center flex-wrap">
              <span className={`px-4 py-2 rounded-full ${
                project.status === 'ready' ? 'bg-green-500' :
                project.status === 'off-plan' ? 'bg-yellow-500' :
                project.status === 'under-construction' ? 'bg-blue-500' :
                'bg-gray-500'
              }`}>
                {project.status === 'ready' ? '🟢 Ready to Move' :
                 project.status === 'off-plan' ? '🟡 Off-Plan' :
                 project.status === 'under-construction' ? '🔵 Under Construction' :
                 '⚪ Completed'}
              </span>
              {project.golden_visa_eligible && (
                <span className="px-4 py-2 bg-yellow-400 text-yellow-900 rounded-full">
                  ⭐ Golden Visa Eligible
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="max-w-7xl mx-auto px-8 -mt-16 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* Property Mix Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 text-sm mb-2">Property Mix</h3>
            {project.property_types && project.property_types.length > 0 ? (
              <div className="space-y-1">
                {project.property_types.map((type, idx) => (
                  <div key={idx} className="text-sm">{type}</div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400">Not specified</p>
            )}
          </div>

          {/* Pricing Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 text-sm mb-2">Pricing</h3>
            <p className="text-2xl font-bold text-blue-600">
              AED {project.price_start_aed?.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">Starting from</p>
            {project.price_end_aed && (
              <p className="text-sm text-gray-600 mt-1">
                Up to AED {project.price_end_aed.toLocaleString()}
              </p>
            )}
          </div>

          {/* Handover Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 text-sm mb-2">Handover</h3>
            <p className="text-xl font-bold">
              {project.handover_date || 'TBA'}
            </p>
          </div>

          {/* Units Card */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 text-sm mb-2">Units</h3>
            <p className="text-2xl font-bold">{project.total_units || 0}</p>
            <p className="text-sm text-green-600">
              {project.available_units || 0} Available
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-lg mb-8 relative z-30">
          <div className="border-b">
            <div className="flex gap-2 p-4">
              <button
                onClick={() => setActiveTab('units')}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  activeTab === 'units'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🏠 Units
              </button>
              <button
                onClick={() => setActiveTab('buildings')}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  activeTab === 'buildings'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🏢 Buildings/Towers
              </button>
              <button
                onClick={() => setActiveTab('marketing')}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  activeTab === 'marketing'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📁 Marketing Materials
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  activeTab === 'info'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📊 Project Info
              </button>

              {/* Project Details AI Button */}
              <button
                onClick={() => setShowProjectDetails(true)}
                className="ml-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 font-semibold shadow-md hover:shadow-lg transition-all"
              >
                ✨ Project Details (AI)
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === 'units' && <UnitsTab project={project} developerId={developerId} />}
            {activeTab === 'buildings' && <BuildingsTab projectId={project.id} />}
            {activeTab === 'marketing' && (
              <MarketingTab 
                project={project} 
                attachments={attachments}
                onUpload={handleFileUpload}
                onDelete={handleDeleteAttachment}
                uploading={uploading}
              />
            )}
            {activeTab === 'info' && <ProjectInfoTab project={project} />}
          </div>
        </div>
      </div>

      {/* Project Details Modal (AI-Generated) */}
      {project && (
        <ProjectDetailsModal
          projectId={project.id}
          projectName={project.name}
          isOpen={showProjectDetails}
          onClose={() => setShowProjectDetails(false)}
        />
      )}
    </div>
  );
}

// UNITS TAB
function UnitsTab({ project, developerId }: { project: Project; developerId: string | undefined }) {
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showTravelModal, setShowTravelModal] = useState(false);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/v1/admin/projects/${project.id}/units`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch units');
        
        const data = await response.json();
        setUnits(data.units || []);
        setError(null);
      } catch (err) {
        console.error('Error fetching units:', err);
        setError('Failed to load units');
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, [project.id]);

  const handleViewLocation = (unit: any) => {
    setSelectedProperty(unit);
    setShowLocationModal(true);
  };

  const handleDiscoverVideos = (unit: any) => {
    setSelectedProperty(unit);
    setShowVideoModal(true);
  };

  const handlePlanTravel = (unit: any) => {
    setSelectedProperty(unit);
    setShowTravelModal(true);
  };

  const handleGenerateReport = async (propertyId: number) => {
    try {
      // Show loading state
      const button = document.activeElement as HTMLButtonElement;
      const originalText = button?.textContent || '';
      if (button) button.textContent = '⏳ Generating...';
      
      const token = localStorage.getItem('token');
      const response = await fetch(
        `/api/v1/reports/generate?property_id=${propertyId}&report_type=quick&language=en`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }
      
      const data = await response.json();
      
      // Download the PDF with authentication
      if (data.download_url) {
        // Create a download link with token
        const downloadUrl = `${data.download_url}?token=${token}`;
        
        // Open in new tab
        window.open(downloadUrl, '_blank');
        
        // Show success message
        toast.success(`Report generated: ${data.pdf_filename} (${data.file_size_kb} KB)`);
      }
      
      // Restore button
      if (button) button.textContent = originalText;
      
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report. Please try again.');
      
      // Restore button
      const button = document.activeElement as HTMLButtonElement;
      if (button) button.textContent = '📄 Report';
    }
  };

  const getLocationScoreBadge = (score: number | null | undefined) => {
    if (score === undefined) {
      return (
        <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-500">
          Loading...
        </span>
      );
    }
    
    if (score === null || score === 0) {
      return (
        <span className="px-2 py-1 text-xs rounded-full bg-gray-200 text-gray-600">
          Not analyzed
        </span>
      );
    }
    
    let colorClass = '';
    if (score >= 17) colorClass = 'bg-green-500 text-white';
    else if (score >= 14) colorClass = 'bg-blue-500 text-white';
    else if (score >= 10) colorClass = 'bg-yellow-500 text-white';
    else colorClass = 'bg-red-500 text-white';
    
    return (
      <span className={`px-2 py-1 text-xs rounded-full font-medium ${colorClass}`}>
        📍 {score}/20
      </span>
    );
  };

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h2 className="text-2xl font-bold">All Units ({units.length})</h2>
        <Link 
          to={`/developers/${developerId}/upload`}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
        >
          + Add Units
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading units...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      ) : units.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full bg-white border rounded-lg">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Building</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Floor</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Beds</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Baths</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net Area</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balcony</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Area</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price/sqft</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">View</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {units.map((unit) => (
                <tr key={unit.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium">{unit.unit_code || '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.building_name || '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.unit_type || unit.property_type || '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.floor || '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.bedrooms ? `${unit.bedrooms}` : '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.bathrooms || '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.net_area ? `${unit.net_area.toLocaleString()}` : '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.balcony_area ? `${unit.balcony_area.toLocaleString()}` : '-'}</td>
                  <td className="px-4 py-3 text-sm">{unit.total_area ? `${unit.total_area.toLocaleString()}` : '-'}</td>
                  <td className="px-4 py-3 text-sm font-medium">
                    {unit.asking_price ? `AED ${unit.asking_price.toLocaleString()}` : (unit.price_aed ? `AED ${unit.price_aed.toLocaleString()}` : '-')}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {unit.price_per_sqft ? `AED ${unit.price_per_sqft.toLocaleString()}` : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">{unit.view || '-'}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                      {unit.status || unit.unit_status || unit.availability_status || 'Available'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleGenerateReport(unit.id)}
                        className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium text-xs"
                        title="Generate Investment Report"
                      >
                        📄 Report
                      </button>
                      <button
                        onClick={() => window.open(`mailto:?subject=Interested in Unit ${unit.unit_code || unit.id}&body=I'm interested in this property`, '_blank')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        BUY
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <p className="text-gray-600 mb-4">No units added to this project yet</p>
          <Link 
            to={`/developers/${developerId}/upload`}
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Upload Units
          </Link>
        </div>
      )}

      {/* Location Insights Modal */}
      {selectedProperty && (
        <LocationInsightsModal
          isOpen={showLocationModal}
          onClose={() => {
            setShowLocationModal(false);
            setSelectedProperty(null);
          }}
          propertyId={selectedProperty.id}
          location={project.location || 'Dubai'}
          buildingName={project.name || 'Property'}
          latitude={selectedProperty.latitude}
          longitude={selectedProperty.longitude}
        />
      )}

      {/* Video Discovery Modal */}
      {selectedProperty && (
        <VideoDiscoveryModal
          isOpen={showVideoModal}
          onClose={() => {
            setShowVideoModal(false);
            setSelectedProperty(null);
          }}
          context={{
            type: 'property',
            property_id: selectedProperty.id,
            location: project.location,
            project_name: project.name
          }}
          title={`${project.name} - ${selectedProperty.property_type}`}
        />
      )}

      {/* Travel Planner Modal */}
      {selectedProperty && (
        <TravelPlannerModal
          isOpen={showTravelModal}
          onClose={() => {
            setShowTravelModal(false);
            setSelectedProperty(null);
          }}
          propertyId={selectedProperty.id}
          propertyName={project.name}
          location={project.location || 'Dubai'}
        />
      )}
    </div>
  );
}

// MARKETING TAB
function MarketingTab({ 
  project, 
  attachments, 
  onUpload, 
  onDelete, 
  uploading 
}: { 
  project: Project; 
  attachments: Attachment[];
  onUpload: (file: File, category: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  uploading: boolean;
}) {
  const brochures = attachments.filter(a => a.file_category === 'brochure');
  const videos = attachments.filter(a => a.file_category === 'video');
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, category: string) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file, category);
      e.target.value = ''; // Reset input
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Marketing Materials</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Brochures */}
        <div>
          <h3 className="text-lg font-semibold mb-3">📄 Brochures & PDFs</h3>
          
          {/* Upload Button */}
          <label className="block mb-4">
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => handleFileChange(e, 'brochure')}
              disabled={uploading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-600 file:text-white
                hover:file:bg-blue-700
                disabled:opacity-50"
            />
          </label>

          {/* List of brochures */}
          <div className="space-y-2">
            {brochures.map(file => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-blue-600">📎</span>
                  <span className="text-sm font-medium">{file.original_filename}</span>
                  <span className="text-xs text-gray-500">({(file.file_size / 1024).toFixed(0)} KB)</span>
                </div>
                <button
                  onClick={() => onDelete(file.id)}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Delete
                </button>
              </div>
            ))}
            {brochures.length === 0 && (
              <p className="text-gray-500 text-sm">No brochures uploaded yet</p>
            )}
          </div>
        </div>

        {/* Videos */}
        <div>
          <h3 className="text-lg font-semibold mb-3">🎥 Videos & Media</h3>
          
          {/* Upload Button */}
          <label className="block mb-4">
            <input
              type="file"
              accept="video/*,.mp4,.mov,.avi"
              onChange={(e) => handleFileChange(e, 'video')}
              disabled={uploading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-green-600 file:text-white
                hover:file:bg-green-700
                disabled:opacity-50"
            />
          </label>

          {/* List of videos */}
          <div className="space-y-2">
            {videos.map(file => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-green-600">▶️</span>
                  <span className="text-sm font-medium">{file.original_filename}</span>
                  <span className="text-xs text-gray-500">({(file.file_size / (1024*1024)).toFixed(1)} MB)</span>
                </div>
                <button
                  onClick={() => onDelete(file.id)}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Delete
                </button>
              </div>
            ))}
            {videos.length === 0 && (
              <p className="text-gray-500 text-sm">No videos uploaded yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold mb-3">📝 Description</h3>
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-gray-700 whitespace-pre-wrap">
            {project.description || 'No description available'}
          </p>
        </div>
      </div>
    </div>
  );
}

interface NoteHistory {
  id: number;
  note_text: string;
  created_at: string;
  created_by: string;
}

// PROJECT INFO TAB
function ProjectInfoTab({ project }: { project: Project }) {
  const [adminNotes, setAdminNotes] = useState(project.admin_notes || '');
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [history, setHistory] = useState<NoteHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const navigate = useNavigate();

  // Sync state when project changes
  useEffect(() => {
    setAdminNotes(project.admin_notes || '');
    setSaveStatus('idle');
    loadHistory();
  }, [project.id, project.admin_notes]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const token = localStorage.getItem('token');
      
      const response = await fetch(`/api/v1/admin/projects/${project.id}/notes-history`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setHistory(data.history || []);
      }
    } catch (error) {
      console.error('Error loading notes history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      setSaving(true);
      setSaveStatus('idle');
      
      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      const token = localStorage.getItem('token');
      
      const response = await fetch(`/api/v1/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ admin_notes: adminNotes })
      });

      if (!response.ok) {
        throw new Error('Failed to save notes');
      }

      setSaveStatus('success');
      timeoutRef.current = setTimeout(() => setSaveStatus('idle'), 3000);
      
      // Reload history after successful save
      loadHistory();
    } catch (error) {
      console.error('Error saving notes:', error);
      setSaveStatus('error');
      timeoutRef.current = setTimeout(() => setSaveStatus('idle'), 3000);
    } finally {
      setSaving(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Project Information</h2>

      <div className="space-y-6">
        {/* Amenities */}
        {project.amenities && project.amenities.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-3">🏊 Amenities</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {project.amenities.map((amenity, idx) => (
                <div key={idx} className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <span className="text-green-600">✓</span>
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unique Features */}
        {project.unique_features && project.unique_features.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-3">⭐ Unique Features</h3>
            <div className="space-y-2">
              {project.unique_features.map((feature, idx) => (
                <div key={idx} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  {feature}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nearby Landmarks */}
        {project.landmarks && project.landmarks.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-3">📍 Nearby Landmarks</h3>
            <div className="space-y-2">
              {project.landmarks.map((landmark, idx) => (
                <div key={idx} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  {landmark}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Map */}
        <div>
          <h3 className="text-lg font-semibold mb-3">🗺️ Location Map</h3>
          {(project.map_latitude && project.map_longitude) ? (
            <>
              <div className="rounded-lg overflow-hidden border border-gray-200" style={{ height: '400px' }}>
                <iframe
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  style={{ border: 0 }}
                  src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyAOLG1JM0yqBGYGvIZGxTKi8H_oSP-ybL4&q=${project.map_latitude},${project.map_longitude}&zoom=15`}
                  allowFullScreen
                />
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                📍 {project.name}, {project.location}
              </p>
            </>
          ) : (
            <div className="p-8 bg-gray-50 border border-gray-200 rounded-lg text-center">
              <MapPin className="mx-auto mb-2 text-gray-400" size={32} />
              <p className="text-gray-600 mb-1">{project.name}</p>
              <p className="text-gray-500 text-sm">{project.location}</p>
              <p className="text-xs text-gray-400 mt-3">
                Map will appear once project location is geocoded
              </p>
            </div>
          )}
        </div>

        {/* Admin Notes */}
        <div>
          <h3 className="text-lg font-semibold mb-3">📝 Admin Notes (Internal)</h3>
          <textarea
            className="w-full p-4 border border-gray-300 rounded-lg"
            rows={4}
            placeholder="Add internal notes about this project..."
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
          ></textarea>
          <div className="flex items-center gap-3 mt-2">
            <button 
              onClick={handleSaveNotes}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Notes'}
            </button>
            {saveStatus === 'success' && (
              <span className="text-green-600 text-sm font-medium">✓ Saved successfully</span>
            )}
            {saveStatus === 'error' && (
              <span className="text-red-600 text-sm font-medium">✗ Failed to save</span>
            )}
          </div>

          {/* Notes History */}
          <div className="mt-6">
            <h4 className="text-md font-semibold mb-3 flex items-center gap-2">
              📜 Change History
              {loadingHistory && <span className="text-xs text-gray-500">(loading...)</span>}
            </h4>
            
            {history.length === 0 ? (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center">
                <p className="text-gray-500 text-sm">No history yet. Changes will appear here after you save notes.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {history.map((entry, idx) => (
                  <div key={entry.id} className="p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-semibold">
                          {idx + 1}
                        </span>
                        <span className="text-sm text-gray-600">
                          {formatDateTime(entry.created_at)}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        by {entry.created_by}
                      </span>
                    </div>
                    <div className="pl-8">
                      <p className="text-gray-700 whitespace-pre-wrap text-sm">
                        {entry.note_text || <span className="italic text-gray-400">No note text</span>}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
// BUILDINGS TAB
function BuildingsTab({ projectId }: { projectId: number }) {
  const [buildings, setBuildings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBuilding, setSelectedBuilding] = useState<number | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/v1/admin/projects/${projectId}/buildings`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (!response.ok) throw new Error('Failed to fetch buildings');
        
        const data = await response.json();
        setBuildings(data.buildings || []);
      } catch (err) {
        console.error('Error fetching buildings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, [projectId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (buildings.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">🏢</div>
        <h3 className="text-xl font-semibold text-gray-700 mb-2">No Buildings Found</h3>
        <p className="text-gray-500">This project doesn't have any buildings/towers recorded yet.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
          <div className="text-3xl mb-2">🏢</div>
          <div className="text-2xl font-bold text-blue-900">{buildings.length}</div>
          <div className="text-sm text-blue-700 font-medium">Total Buildings/Towers</div>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
          <div className="text-3xl mb-2">🏠</div>
          <div className="text-2xl font-bold text-green-900">
            {buildings.reduce((sum, b) => sum + (b.unit_count || 0), 0)}
          </div>
          <div className="text-sm text-green-700 font-medium">Total Units</div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200">
          <div className="text-3xl mb-2">✅</div>
          <div className="text-2xl font-bold text-orange-900">
            {buildings.reduce((sum, b) => sum + (b.available_units || 0), 0)}
          </div>
          <div className="text-sm text-orange-700 font-medium">Available Units</div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
          <div className="text-3xl mb-2">💰</div>
          <div className="text-2xl font-bold text-purple-900">
            {buildings.length > 0 
              ? `${(buildings.reduce((sum, b) => sum + (b.avg_price || 0), 0) / buildings.length / 1000000).toFixed(2)}M`
              : 'N/A'
            }
          </div>
          <div className="text-sm text-purple-700 font-medium">Avg Price (AED)</div>
        </div>
      </div>

      {/* Buildings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {buildings.map((building) => (
          <div
            key={building.id}
            className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:shadow-xl transition-all hover:border-blue-400 cursor-pointer"
            onClick={() => setSelectedBuilding(selectedBuilding === building.id ? null : building.id)}
          >
            {/* Building Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">🏢</span>
                  <h3 className="text-xl font-bold text-gray-900">{building.building_name}</h3>
                </div>
                {building.building_type && (
                  <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                    {building.building_type}
                  </span>
                )}
              </div>
              {building.tower_code && (
                <div className="bg-gray-100 px-3 py-1 rounded-lg">
                  <span className="text-xs text-gray-600 font-mono">{building.tower_code}</span>
                </div>
              )}
            </div>

            {/* Building Stats */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">{building.unit_count || 0}</div>
                <div className="text-xs text-gray-600">Total Units</div>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <div className="text-2xl font-bold text-green-700">{building.available_units || 0}</div>
                <div className="text-xs text-gray-600">Available</div>
              </div>
            </div>

            {/* Price Range */}
            {building.min_price && building.max_price && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg mb-4">
                <div className="text-xs text-gray-600 mb-1">Price Range</div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      {(building.min_price / 1000000).toFixed(2)}M AED
                    </div>
                    <div className="text-xs text-gray-500">Min</div>
                  </div>
                  <div className="text-gray-400">→</div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      {(building.max_price / 1000000).toFixed(2)}M AED
                    </div>
                    <div className="text-xs text-gray-500">Max</div>
                  </div>
                </div>
              </div>
            )}

            {/* Expanded Details */}
            {selectedBuilding === building.id && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {building.avg_price && (
                    <div>
                      <span className="text-gray-600">Avg Price:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {(building.avg_price / 1000000).toFixed(2)}M AED
                      </span>
                    </div>
                  )}
                  {building.avg_area && (
                    <div>
                      <span className="text-gray-600">Avg Area:</span>
                      <span className="ml-2 font-semibold text-gray-900">
                        {building.avg_area.toFixed(0)} sqft
                      </span>
                    </div>
                  )}
                  {building.total_floors && (
                    <div>
                      <span className="text-gray-600">Floors:</span>
                      <span className="ml-2 font-semibold text-gray-900">{building.total_floors}</span>
                    </div>
                  )}
                  {building.units_per_floor && (
                    <div>
                      <span className="text-gray-600">Units/Floor:</span>
                      <span className="ml-2 font-semibold text-gray-900">{building.units_per_floor}</span>
                    </div>
                  )}
                  {building.completion_date && (
                    <div className="col-span-2">
                      <span className="text-gray-600">Completion:</span>
                      <span className="ml-2 font-semibold text-gray-900">{building.completion_date}</span>
                    </div>
                  )}
                  {building.handover_status && (
                    <div className="col-span-2">
                      <span className="inline-block px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                        {building.handover_status}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
