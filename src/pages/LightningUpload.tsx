import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { getToken } from '../utils/auth';

interface UploadResult {
  success: boolean;
  file_name: string;
  properties_found: number;
  properties_imported?: number;
  errors_count?: number;
  message?: string;
}

export default function LightningUpload() {
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [developer, setDeveloper] = useState('');
  const [project, setProject] = useState('');
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
      setResults(null);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please select at least one file');
      toast.error('Please select at least one file');
      return;
    }

    console.log('Starting Lightning Upload...');
    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      if (developer) formData.append('developer_name', developer);
      if (project) formData.append('project_name', project);

      const token = getToken();
      if (!token) {
        toast.error('Not authenticated. Please log in again.');
        setUploading(false);
        return;
      }

      const response = await axios.post(
        '/api/admin/lightning-upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`,
          },
          timeout: 0, // No timeout
        }
      );

      console.log('Lightning Upload response:', response.data);
      setResults(response.data);

      const imported = response.data.total_properties_imported || 0;
      if (imported > 0) {
        toast.success(`Successfully imported ${imported} properties!`);
      } else {
        toast.success('Upload complete!');
      }
    } catch (err: any) {
      console.error('Lightning Upload error:', err);
      const errorMsg = err.response?.data?.detail || err.message || 'Upload failed';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setUploading(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setDeveloper('');
    setProject('');
    setResults(null);
    setError('');
  };

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            ⚡ Lightning Upload
          </h1>
          <p className="text-gray-600">
            Fast, reliable property import for PDFs and Excel files
          </p>
        </div>

        {/* Upload Form */}
        {!results && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            {/* File Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Files (PDF, Excel, CSV, Images, Word)
              </label>
              <input
                type="file"
                multiple
                accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
              />
              {files.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm text-gray-600 mb-2">
                    {files.length} file(s) selected:
                  </p>
                  <ul className="text-sm text-gray-500 space-y-1">
                    {files.map((file, idx) => (
                      <li key={idx}>
                        📄 {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Developer & Project */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-700">
                💡 <strong>Smart Auto-Detection:</strong> Developer names are automatically extracted from PDF content 
                (headers, text, building names). Leave blank to use auto-detection for multiple developers.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Developer Name (Optional - Auto-detected)
                </label>
                <input
                  type="text"
                  value={developer}
                  onChange={(e) => setDeveloper(e.target.value)}
                  placeholder="Leave blank for auto-detection"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name (Optional - Uses filename)
                </label>
                <input
                  type="text"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  placeholder="Leave blank to use filename"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">❌ {error}</p>
              </div>
            )}

            {/* Upload Button */}
            <button
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className={`w-full py-3 px-4 rounded-md font-semibold text-white transition-colors ${
                uploading || files.length === 0
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {uploading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Uploading & Importing...
                </span>
              ) : (
                `⚡ Upload & Import ${files.length} File(s)`
              )}
            </button>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-green-600 mb-2">
                ✅ Upload Complete!
              </h2>
              <p className="text-gray-600">{results.message}</p>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-blue-600">
                  {results.files_processed}
                </div>
                <div className="text-sm text-gray-600">Files Processed</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-green-600">
                  {results.total_properties_found}
                </div>
                <div className="text-sm text-gray-600">Properties Found</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">
                  {results.total_properties_imported}
                </div>
                <div className="text-sm text-gray-600">Imported</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-red-600">
                  {results.total_errors}
                </div>
                <div className="text-sm text-gray-600">Errors</div>
              </div>
            </div>

            {/* Per-File Results */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">File Details:</h3>
              <div className="space-y-3">
                {results.files.map((file: UploadResult, idx: number) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-lg border ${
                      file.success
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">
                        {file.success ? '✅' : '❌'} {file.file_name}
                      </span>
                      {file.success && (
                        <span className="text-sm text-gray-600">
                          {file.properties_imported} / {file.properties_found} imported
                        </span>
                      )}
                    </div>
                    {!file.success && file.message && (
                      <p className="text-sm text-red-600">{file.message}</p>
                    )}
                    {file.errors_count && file.errors_count > 0 && (
                      <p className="text-sm text-orange-600">
                        {file.errors_count} errors during import
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleReset}
                className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold transition-colors"
              >
                📤 Upload More Files
              </button>
              <button
                onClick={() => navigate('/properties')}
                className="flex-1 py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700 font-semibold transition-colors"
              >
                👁️ View All Properties
              </button>
            </div>
            
            {/* Quick Stats - Show if properties were imported */}
            {results.total_properties_imported > 0 && (
              <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      🎉 Successfully imported {results.total_properties_imported} properties!
                    </p>
                    <p className="text-xs text-gray-600">
                      Click "View All Properties" to see your newly imported listings
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/properties')}
                    className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-semibold transition-colors shadow-md hover:shadow-lg"
                  >
                    View Now →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Features */}
        <div className="mt-8 bg-gray-50 rounded-lg p-6">
          <h3 className="font-semibold mb-3">✨ Features:</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>⚡ <strong>Fast:</strong> Direct table extraction for PDFs & Excel (no AI delays)</li>
            <li>📄 <strong>Multi-Page PDFs:</strong> Handles continuation tables automatically</li>
            <li>📊 <strong>Excel/CSV:</strong> Direct column mapping for instant import</li>
            <li>📸 <strong>Images:</strong> Vision AI extracts from screenshots & photos</li>
            <li>📝 <strong>Word Documents:</strong> Extracts from DOCX files</li>
            <li>🤖 <strong>Auto-Detection:</strong> Developer names extracted from content</li>
            <li>🔄 <strong>Batch Upload:</strong> Process multiple files at once</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

