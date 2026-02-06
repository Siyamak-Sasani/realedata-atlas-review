import { useState, useEffect } from 'react';
import { Upload, Link, Edit, FileText, X, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface CompanyProfileManagerProps {
  developerId: number;
  developerName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ProfileData {
  company_description?: string;
  company_profile_text?: string;
  company_website_url?: string;
  year_founded?: number;
  total_projects?: number;
  specialty?: string;
  company_size?: string;
  has_profile_pdf?: boolean;
}

export function CompanyProfileManager({ developerId, developerName, onClose, onSuccess }: CompanyProfileManagerProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'import' | 'manual'>('upload');
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>({});
  
  // PDF Upload
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  
  // Website Import
  const [websiteUrl, setWebsiteUrl] = useState('');
  
  // Manual Edit
  const [manualForm, setManualForm] = useState({
    company_description: '',
    company_profile_text: '',
    company_website_url: '',
    year_founded: '',
    total_projects: '',
    specialty: '',
    company_size: ''
  });

  useEffect(() => {
    loadCurrentProfile();
  }, [developerId]);

  const loadCurrentProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/developers/${developerId}/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
        setManualForm({
          company_description: data.company_description || '',
          company_profile_text: data.company_profile_text || '',
          company_website_url: data.company_website_url || '',
          year_founded: data.year_founded || '',
          total_projects: data.total_projects || '',
          specialty: data.specialty || '',
          company_size: data.company_size || ''
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) {
      toast.error('Please select a PDF file');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', pdfFile);

      const response = await fetch(`/api/v1/admin/developers/${developerId}/upload-profile`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Upload failed');
      }

      const result = await response.json();
      toast.success(result.message);
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleWebsiteImport = async () => {
    if (!websiteUrl.trim()) {
      toast.error('Please enter a website URL');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/admin/developers/${developerId}/import-from-website`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ website_url: websiteUrl })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Import failed');
      }

      const result = await response.json();
      toast.success(result.message);
      if (result.description_preview) {
        toast.success(`Preview: ${result.description_preview}`);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to import from website');
    } finally {
      setLoading(false);
    }
  };

  const handleManualUpdate = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Build request body with only non-empty fields
      const requestBody: any = {};
      Object.entries(manualForm).forEach(([key, value]) => {
        if (value !== '') {
          if (key === 'year_founded' || key === 'total_projects') {
            requestBody[key] = parseInt(value as string);
          } else {
            requestBody[key] = value;
          }
        }
      });

      const response = await fetch(`/api/v1/admin/developers/${developerId}/update-profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Update failed');
      }

      const result = await response.json();
      toast.success(result.message);
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/v1/developers/${developerId}/profile-pdf`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error('PDF not found');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${developerName}_Company_Profile.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('PDF downloaded successfully');
    } catch (error) {
      toast.error('Failed to download PDF');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-indigo-600 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Company Profile Manager</h2>
            <p className="text-purple-100 text-sm mt-1">{developerName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Current Status */}
        {profileData.has_profile_pdf && (
          <div className="p-4 bg-green-50 border-b border-green-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-800">
              <FileText className="w-5 h-5" />
              <span className="font-medium">PDF profile is available</span>
            </div>
            <button
              onClick={downloadPdf}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Download PDF
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'upload'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <Upload className="w-5 h-5 inline mr-2" />
            Upload PDF
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'import'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <Link className="w-5 h-5 inline mr-2" />
            Import Website
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${
              activeTab === 'manual'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <Edit className="w-5 h-5 inline mr-2" />
            Manual Edit
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* PDF Upload Tab */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="pdf-upload"
                />
                <label htmlFor="pdf-upload" className="cursor-pointer">
                  <span className="text-purple-600 hover:text-purple-700 font-medium">
                    Click to upload
                  </span>
                  <span className="text-gray-600"> or drag and drop</span>
                </label>
                <p className="text-sm text-gray-500 mt-2">PDF up to 10MB</p>
                {pdfFile && (
                  <div className="mt-4 p-3 bg-purple-50 rounded-lg">
                    <p className="text-sm font-medium text-purple-900">{pdfFile.name}</p>
                    <p className="text-xs text-purple-600 mt-1">
                      {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                )}
              </div>
              <button
                onClick={handlePdfUpload}
                disabled={!pdfFile || loading}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Upload PDF
                  </>
                )}
              </button>
            </div>
          )}

          {/* Website Import Tab */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Developer Website URL
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://developer.com/about"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-sm text-gray-500 mt-2">
                  Enter the URL of the developer's about page or company profile page.
                  We'll automatically extract the company information.
                </p>
              </div>
              <button
                onClick={handleWebsiteImport}
                disabled={!websiteUrl.trim() || loading}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Link className="w-5 h-5" />
                    Import from Website
                  </>
                )}
              </button>
            </div>
          )}

          {/* Manual Edit Tab */}
          {activeTab === 'manual' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Description (Short)
                </label>
                <textarea
                  value={manualForm.company_description}
                  onChange={(e) => setManualForm({ ...manualForm, company_description: e.target.value })}
                  placeholder="Brief company description (500 chars max)"
                  rows={3}
                  maxLength={500}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Company Profile
                </label>
                <textarea
                  value={manualForm.company_profile_text}
                  onChange={(e) => setManualForm({ ...manualForm, company_profile_text: e.target.value })}
                  placeholder="Detailed company information..."
                  rows={6}
                  maxLength={5000}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={manualForm.company_website_url}
                    onChange={(e) => setManualForm({ ...manualForm, company_website_url: e.target.value })}
                    placeholder="https://developer.com"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Year Founded
                  </label>
                  <input
                    type="number"
                    value={manualForm.year_founded}
                    onChange={(e) => setManualForm({ ...manualForm, year_founded: e.target.value })}
                    placeholder="2010"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Projects
                  </label>
                  <input
                    type="number"
                    value={manualForm.total_projects}
                    onChange={(e) => setManualForm({ ...manualForm, total_projects: e.target.value })}
                    placeholder="50"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Specialty
                  </label>
                  <input
                    type="text"
                    value={manualForm.specialty}
                    onChange={(e) => setManualForm({ ...manualForm, specialty: e.target.value })}
                    placeholder="Luxury Residential"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Size
                  </label>
                  <select
                    value={manualForm.company_size}
                    onChange={(e) => setManualForm({ ...manualForm, company_size: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Select size</option>
                    <option value="Small">Small (1-50 employees)</option>
                    <option value="Medium">Medium (51-500 employees)</option>
                    <option value="Large">Large (500+ employees)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleManualUpdate}
                disabled={loading}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Edit className="w-5 h-5" />
                    Save Profile
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
