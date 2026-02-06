import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

interface AtlasReview {
  id: number;
  review_id: string;
  triggered_by: string;
  trigger_type: string;
  scope: string;
  status: string;
  created_at: string;
  completed_at?: string;
  progress_percent: number;
  total_issues: number;
  security_score?: number;
  code_quality_score?: number;
  production_ready?: boolean;
  certification_level?: string;
  full_report?: string;
}

type ActiveSection = 'overview' | 'automated' | 'scoring' | 'insights' | 'upload';

export default function AtlasPlus() {
  const [reviews, setReviews] = useState<AtlasReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [selectedReview, setSelectedReview] = useState<AtlasReview | null>(null);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [uploads, setUploads] = useState<any[]>([]);
  const [uploadsLoading, setUploadsLoading] = useState(false);

  // Debug: Log activeSection changes and scroll to content
  useEffect(() => {
    console.log('🔍 Active Section Changed:', activeSection);
    
    // Scroll to content section when activeSection changes
    if (activeSection !== 'overview') {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        const contentSection = document.querySelector('[data-section-content]');
        if (contentSection) {
          contentSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  }, [activeSection]);

  useEffect(() => {
    loadReviews();
    loadUploads();
  }, []);

  const openClaudeCode = () => {
    // Open VSCode - this will bring it to front if already open with Claude Code
    window.open('vscode://file/Users/siyamaksasani/Desktop/PythonCoder', '_blank');
  };

  const loadReviews = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/devops/atlas/reviews', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('📊 Reviews API Response:', data);
        
        // Backend returns array directly, not wrapped in {reviews: [...]}
        const reviewsArray = Array.isArray(data) ? data : data.reviews || [];
        console.log('📊 Processed Reviews Array:', reviewsArray);
        
        // Filter out any invalid reviews (missing review_id)
        const validReviews = reviewsArray.filter((r: any) => r && r.review_id);
        console.log('✅ Valid Reviews:', validReviews);
        
        setReviews(validReviews);
      } else {
        console.error('Reviews API error:', response.status, response.statusText);
        setReviews([]);
      }
    } catch (error) {
      console.error('Failed to load reviews:', error);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const loadUploads = async () => {
    try {
      setUploadsLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/devops/atlas/uploads?limit=50', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        // Backend returns array directly
        setUploads(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Failed to load uploads:', error);
    } finally {
      setUploadsLoading(false);
    }
  };

  const triggerReview = async () => {
    setTriggering(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/devops/atlas/reviews/trigger', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          property_id: 'sample-property-123',
          review_type: 'comprehensive'
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Review triggered! ID: ' + data.review_id);
        loadReviews();
      } else {
        const error = await response.json();
        toast.error('Failed to trigger review: ' + error.detail);
      }
    } catch (error) {
      console.error('Failed to trigger review:', error);
      toast.error('Error triggering review');
    } finally {
      setTriggering(false);
    }
  };

  const handleFileUpload = async () => {
    if (uploadFiles.length === 0) {
      toast.error('Please select at least one file to upload');
      return;
    }

    // Prompt for developer name (required by backend)
    const developerName = prompt('Enter developer name (required):');
    if (!developerName || !developerName.trim()) {
      toast.error('Developer name is required');
      return;
    }

    // Optional: prompt for project name
    const projectName = prompt('Enter project name (optional, press Cancel to skip):');

    setUploading(true);
    setUploadResult(null);

    try {
      const token = localStorage.getItem('token');
      const results = [];

      // Upload files one at a time (backend accepts single file)
      for (const file of uploadFiles) {
        const formData = new FormData();
        formData.append('file', file); // 'file' singular, not 'files'
        formData.append('developer_name', developerName.trim());
        if (projectName && projectName.trim()) {
          formData.append('project_name', projectName.trim());
        }
        formData.append('source_type', 'manual');

        const response = await fetch('/api/v1/devops/atlas/uploads', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        if (response.ok) {
          const data = await response.json();
          results.push({ filename: file.name, status: 'success', data });
        } else {
          const error = await response.json();
          results.push({ filename: file.name, status: 'failed', error: error.detail });
        }
      }

      setUploadResult({ results });
      setUploadFiles([]);
      // Refresh uploads list
      loadUploads();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Error uploading files');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setUploadFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setUploadFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900">Atlas+ Console</h1>
            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full">
              In Development
            </span>
          </div>
          <button
            onClick={openClaudeCode}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all"
          >
            <span className="text-lg">🤖</span>
            <span>Claude Code</span>
          </button>
        </div>
        <p className="text-gray-600">
          Enhanced property intelligence powered by AI-driven analysis and automated quality reviews.
        </p>
      </div>

      {/* Development Notice */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">Development Status</h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                Atlas+ is currently in active development. This console provides access to automated property review
                and quality assurance features powered by Claude AI.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Features Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <button
          onClick={() => setActiveSection('upload')}
          className={`bg-white p-6 rounded-lg shadow-sm border-2 transition-all text-left hover:shadow-md ${
            activeSection === 'upload'
              ? 'border-orange-500 bg-orange-50'
              : 'border-gray-200 hover:border-orange-300'
          }`}
        >
          <div className="text-2xl mb-3">📤</div>
          <h3 className="font-semibold text-gray-900 mb-2">Property Upload</h3>
          <p className="text-sm text-gray-600">
            Upload Excel or PDF files to extract property and unit data automatically.
          </p>
          {activeSection === 'upload' && (
            <div className="mt-3 text-xs text-orange-600 font-medium">ACTIVE</div>
          )}
        </button>

        <button
          onClick={() => setActiveSection('automated')}
          className={`bg-white p-6 rounded-lg shadow-sm border-2 transition-all text-left hover:shadow-md ${
            activeSection === 'automated'
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 hover:border-blue-300'
          }`}
        >
          <div className="text-2xl mb-3">🔍</div>
          <h3 className="font-semibold text-gray-900 mb-2">Automated Reviews</h3>
          <p className="text-sm text-gray-600">
            AI-powered property analysis that checks data quality, completeness, and accuracy.
          </p>
          {activeSection === 'automated' && (
            <div className="mt-3 text-xs text-blue-600 font-medium">ACTIVE</div>
          )}
        </button>

        <button
          onClick={() => setActiveSection('scoring')}
          className={`bg-white p-6 rounded-lg shadow-sm border-2 transition-all text-left hover:shadow-md ${
            activeSection === 'scoring'
              ? 'border-green-500 bg-green-50'
              : 'border-gray-200 hover:border-green-300'
          }`}
        >
          <div className="text-2xl mb-3">⚡</div>
          <h3 className="font-semibold text-gray-900 mb-2">Quality Scoring</h3>
          <p className="text-sm text-gray-600">
            Comprehensive quality metrics and actionable recommendations for property listings.
          </p>
          {activeSection === 'scoring' && (
            <div className="mt-3 text-xs text-green-600 font-medium">ACTIVE</div>
          )}
        </button>

        <button
          onClick={() => setActiveSection('insights')}
          className={`bg-white p-6 rounded-lg shadow-sm border-2 transition-all text-left hover:shadow-md ${
            activeSection === 'insights'
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-200 hover:border-purple-300'
          }`}
        >
          <div className="text-2xl mb-3">📊</div>
          <h3 className="font-semibold text-gray-900 mb-2">Insights Dashboard</h3>
          <p className="text-sm text-gray-600">
            Track review history, quality trends, and data enrichment progress over time.
          </p>
          {activeSection === 'insights' && (
            <div className="mt-3 text-xs text-purple-600 font-medium">ACTIVE</div>
          )}
        </button>
      </div>

      {/* Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="space-y-3">
          <button
            onClick={triggerReview}
            disabled={triggering}
            className="w-full md:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-lg transition-colors"
          >
            {triggering ? 'Triggering Review...' : '🚀 Trigger Property Review'}
          </button>
          <p className="text-sm text-gray-500">
            Test the automated review system with a sample property
          </p>
        </div>
      </div>

      {/* Content Sections */}
      {activeSection === 'overview' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Getting Started</h2>
          <div className="prose max-w-none">
            <p className="text-gray-600 mb-4">
              Welcome to Atlas+ Console! Click on any of the sections above to explore:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-600">
              <li><strong>Property Upload:</strong> Upload Excel or PDF files to extract property and unit data</li>
              <li><strong>Automated Reviews:</strong> View and trigger code reviews with full reports</li>
              <li><strong>Quality Scoring:</strong> See detailed metrics and scores for all reviews</li>
              <li><strong>Insights Dashboard:</strong> Track review trends and analytics over time</li>
            </ul>
          </div>
        </div>
      )}

      {activeSection === 'upload' && (
        <div className="space-y-6" data-section-content>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Property Files</h2>
            <p className="text-gray-600 mb-6">
              Upload Excel (.xlsx, .xls) or PDF files containing property and unit information.
              The system will automatically extract and process the data.
            </p>

            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-orange-400 transition-colors">
              <input
                type="file"
                id="file-upload"
                multiple
                accept=".xlsx,.xls,.pdf"
                onChange={handleFileSelect}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <div className="text-5xl mb-4">📤</div>
                <div className="text-lg font-medium text-gray-700 mb-2">
                  Click to upload or drag and drop
                </div>
                <div className="text-sm text-gray-500">
                  Excel (.xlsx, .xls) or PDF files
                </div>
              </label>
            </div>

            {/* Selected Files List */}
            {uploadFiles.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Selected Files ({uploadFiles.length})</h3>
                <div className="space-y-2">
                  {uploadFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">
                          {file.name.endsWith('.pdf') ? '📄' : '📊'}
                        </span>
                        <div>
                          <div className="font-medium text-gray-900">{file.name}</div>
                          <div className="text-sm text-gray-500">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => removeFile(index)}
                        className="text-red-600 hover:text-red-700 font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Upload Button */}
                <button
                  onClick={handleFileUpload}
                  disabled={uploading}
                  className="mt-4 w-full px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-medium rounded-lg transition-colors"
                >
                  {uploading ? 'Uploading...' : `Upload ${uploadFiles.length} File${uploadFiles.length > 1 ? 's' : ''}`}
                </button>
              </div>
            )}
          </div>

          {/* Upload Results */}
          {uploadResult && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Results</h2>

              <div className="space-y-4">
                {uploadResult.results && uploadResult.results.map((result: any, index: number) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg ${
                      result.status === 'success'
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-red-50 border border-red-200'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-semibold text-gray-900">{result.filename}</div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        result.status === 'success'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {result.status}
                      </span>
                    </div>

                    {result.status === 'success' && result.data && (
                      <div className="mt-3 space-y-2 text-sm">
                        <div className="text-gray-700">
                          <strong>Units Extracted:</strong> {result.data.units_extracted || 0}
                        </div>
                        {result.data.property_name && (
                          <div className="text-gray-700">
                            <strong>Property:</strong> {result.data.property_name}
                          </div>
                        )}
                        {result.data.upload_id && (
                          <div className="text-gray-700">
                            <strong>Upload ID:</strong> {result.data.upload_id}
                          </div>
                        )}
                      </div>
                    )}

                    {result.error && (
                      <div className="mt-2 text-sm text-red-700">
                        <strong>Error:</strong> {result.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload History */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Upload History</h2>
              <button
                onClick={loadUploads}
                className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                🔄 Refresh
              </button>
            </div>

            {uploadsLoading ? (
              <div className="text-center py-8 text-gray-500">Loading uploads...</div>
            ) : uploads.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No uploads yet. Upload files above to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Filename
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Developer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Project
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Uploaded
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Size
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {uploads.map((upload, index) => (
                      <tr key={upload.upload_id || index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className="text-lg mr-2">
                              {upload.file_type === 'pdf' ? '📄' : '📊'}
                            </span>
                            <div className="text-sm font-medium text-gray-900">
                              {upload.filename}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {upload.developer_name || '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {upload.project_name || '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            upload.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : upload.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : upload.status === 'processing'
                              ? 'bg-blue-100 text-blue-800'
                              : upload.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {upload.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {upload.uploaded_at ? new Date(upload.uploaded_at).toLocaleString() : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {upload.file_size ? `${(upload.file_size / 1024 / 1024).toFixed(2)} MB` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'automated' && (
        <div className="space-y-6" data-section-content>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Reviews</h2>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading reviews...</div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No reviews yet. Trigger a review to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Review ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Scope
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Progress
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {reviews.slice(0, 10).map((review) => (
                      <tr key={review.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          {review.review_id?.slice(0, 20) || 'N/A'}...
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                            {review.scope}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            review.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : review.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : review.status === 'running'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {review.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          <div className="flex items-center">
                            <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${review.progress_percent}%` }}
                              ></div>
                            </div>
                            <span className="text-xs">{review.progress_percent}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={async () => {
                              try {
                                const token = localStorage.getItem('token');
                                const response = await fetch(`/api/v1/devops/atlas/reviews/${review.review_id}`, {
                                  headers: { 'Authorization': `Bearer ${token}` }
                                });
                                if (response.ok) {
                                  const data = await response.json();
                                  setSelectedReview(data);
                                  // Scroll to review details panel
                                  setTimeout(() => {
                                    document.getElementById('review-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  }, 100);
                                } else {
                                  toast.error(`Failed to load review: ${response.status} ${response.statusText}`);
                                }
                              } catch (error) {
                                console.error('Failed to load review details:', error);
                                toast.error('Error loading review details');
                              }
                            }}
                            className="text-blue-600 hover:text-blue-800 font-medium"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedReview && (
            <div id="review-details" className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Review Details</h2>
                <button
                  onClick={() => setSelectedReview(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-xs text-blue-600 font-medium mb-1">Security Score</div>
                  <div className="text-2xl font-bold text-blue-900">
                    {selectedReview.security_score?.toFixed(1) || 'N/A'}/10
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-xs text-green-600 font-medium mb-1">Code Quality</div>
                  <div className="text-2xl font-bold text-green-900">
                    {selectedReview.code_quality_score?.toFixed(1) || 'N/A'}/10
                  </div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="text-xs text-yellow-600 font-medium mb-1">Total Issues</div>
                  <div className="text-2xl font-bold text-yellow-900">
                    {selectedReview.total_issues || 0}
                  </div>
                </div>
                <div className={`p-4 rounded-lg ${
                  selectedReview.production_ready ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <div className={`text-xs font-medium mb-1 ${
                    selectedReview.production_ready ? 'text-green-600' : 'text-red-600'
                  }`}>
                    Production Ready
                  </div>
                  <div className={`text-2xl font-bold ${
                    selectedReview.production_ready ? 'text-green-900' : 'text-red-900'
                  }`}>
                    {selectedReview.production_ready ? '✓ Yes' : '✗ No'}
                  </div>
                </div>
              </div>
              {selectedReview.full_report && (
                <div className="mt-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Full Report</h3>
                  <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
                    <pre className="whitespace-pre-wrap text-sm text-gray-700">
                      {selectedReview.full_report}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeSection === 'scoring' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6" data-section-content>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quality Scoring Dashboard</h2>
          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading metrics...</div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No reviews available. Trigger a review to see quality metrics.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg border border-blue-200">
                  <div className="text-sm text-blue-600 font-medium mb-2">Average Security Score</div>
                  <div className="text-3xl font-bold text-blue-900">
                    {(reviews
                      .filter(r => r.security_score != null)
                      .reduce((acc, r) => acc + (r.security_score || 0), 0) /
                      reviews.filter(r => r.security_score != null).length || 0
                    ).toFixed(1)}/10
                  </div>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-lg border border-green-200">
                  <div className="text-sm text-green-600 font-medium mb-2">Average Code Quality</div>
                  <div className="text-3xl font-bold text-green-900">
                    {(reviews
                      .filter(r => r.code_quality_score != null)
                      .reduce((acc, r) => acc + (r.code_quality_score || 0), 0) /
                      reviews.filter(r => r.code_quality_score != null).length || 0
                    ).toFixed(1)}/10
                  </div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg border border-purple-200">
                  <div className="text-sm text-purple-600 font-medium mb-2">Production Ready</div>
                  <div className="text-3xl font-bold text-purple-900">
                    {reviews.filter(r => r.production_ready).length}/{reviews.filter(r => r.status === 'completed').length}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Recent Scores</h3>
                <div className="space-y-2">
                  {reviews.slice(0, 5).map((review) => (
                    <div key={review.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="text-sm font-mono text-gray-600">
                          {review.review_id?.slice(0, 30) || 'N/A'}...
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(review.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <div className="text-center">
                          <div className="text-xs text-gray-500">Security</div>
                          <div className="text-lg font-bold text-blue-600">
                            {review.security_score?.toFixed(1) || '-'}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-gray-500">Quality</div>
                          <div className="text-lg font-bold text-green-600">
                            {review.code_quality_score?.toFixed(1) || '-'}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-gray-500">Issues</div>
                          <div className="text-lg font-bold text-yellow-600">
                            {review.total_issues}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSection === 'insights' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6" data-section-content>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Insights Dashboard</h2>
          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading insights...</div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No data available. Trigger reviews to see insights.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                  <div className="text-xs text-gray-500 mb-1">Total Reviews</div>
                  <div className="text-2xl font-bold text-gray-900">{reviews.length}</div>
                </div>
                <div className="bg-white p-4 rounded-lg border-2 border-green-200">
                  <div className="text-xs text-green-600 mb-1">Completed</div>
                  <div className="text-2xl font-bold text-green-700">
                    {reviews.filter(r => r.status === 'completed').length}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-lg border-2 border-yellow-200">
                  <div className="text-xs text-yellow-600 mb-1">Pending</div>
                  <div className="text-2xl font-bold text-yellow-700">
                    {reviews.filter(r => r.status === 'pending').length}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-lg border-2 border-blue-200">
                  <div className="text-xs text-blue-600 mb-1">Running</div>
                  <div className="text-2xl font-bold text-blue-700">
                    {reviews.filter(r => r.status === 'running').length}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Review Timeline</h3>
                <div className="space-y-3">
                  {reviews.slice(0, 10).map((review, index) => (
                    <div key={review.id} className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700">
                        {index + 1}
                      </div>
                      <div className="flex-1 bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-mono text-sm text-gray-700">
                            {review.review_id?.slice(0, 40) || 'N/A'}...
                          </div>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            review.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : review.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : review.status === 'running'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {review.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>{review.scope}</span>
                          <span>•</span>
                          <span>{new Date(review.created_at).toLocaleDateString()}</span>
                          {review.security_score && (
                            <>
                              <span>•</span>
                              <span className="text-blue-600 font-medium">
                                Security: {review.security_score.toFixed(1)}/10
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
