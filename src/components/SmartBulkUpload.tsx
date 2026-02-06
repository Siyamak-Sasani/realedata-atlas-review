import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';

const SmartBulkUpload = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploadStage, setUploadStage] = useState('select');
  const [previewData, setPreviewData] = useState<any>(null);
  const [importResults, setImportResults] = useState<any>(null);
  const [minConfidence, setMinConfidence] = useState('medium');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [supportedFormats, setSupportedFormats] = useState<any>(null);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);

  useEffect(() => {
    loadSupportedFormats();
  }, []);

  const loadSupportedFormats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/admin/supported-formats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setSupportedFormats(response.data);
    } catch (error) {
      console.error('Failed to load supported formats:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    
    if (selectedFiles && selectedFiles.length > 0) {
      const fileArray = Array.from(selectedFiles);
      setFiles(fileArray);
      setError('');
      setUploadStage('select');
      setPreviewData(null);
      setImportResults(null);
      setProgress(0);
      setCurrentFileIndex(0);
    }
  };

  const handleAnalyze = async () => {
    console.log('🔍 handleAnalyze called, files:', files.length);
    
    if (files.length === 0) {
      setError('Please select at least one file first');
      return;
    }

    console.log('✅ Files validation passed');

    // Recommend batch size for large uploads
    if (files.length > 100) {
      const proceed = window.confirm(
        `⚠️ You selected ${files.length} files.\n\n` +
        `For better performance, we recommend uploading in batches of 50 files.\n\n` +
        `Do you want to proceed with all ${files.length} files? (This may take 10-15 minutes)\n\n` +
        `Click Cancel to select fewer files.`
      );
      if (!proceed) {
        return;
      }
    }
    
    // Warn for large Excel files
    const excelFiles = files.filter(f => f.name.endsWith('.xlsx') || f.name.endsWith('.xls'));
    if (excelFiles.length > 0 && excelFiles[0].size > 100000) {
      toast('Large Excel file detected! Processing may take 5-30 minutes. Please be patient.', {
        duration: 8000,
        icon: '📊'
      });
    }

    // Show warning for large batches
    if (files.length > 50) {
      const totalSize = files.reduce((sum, f) => sum + f.size, 0);
      const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(1);
      console.log(`⚠️ Processing ${files.length} files (${totalSizeMB} MB). This may take several minutes...`);
    }

    console.log('📝 Setting stage to analyzing...');
    setUploadStage('analyzing');
    setError('');
    setProgress(10);

    console.log('📦 Creating FormData...');
    const formData = new FormData();
    // Add all files to FormData
    files.forEach((file, index) => {
      formData.append('files', file);
      console.log(`   Added file ${index + 1}: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    });

    console.log(`✅ FormData ready with ${files.length} files`);

    try {
      // Slower progress for large batches
      const progressIncrement = files.length > 50 ? 5 : 10;
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + progressIncrement, 90));
      }, files.length > 50 ? 2000 : 500); // Slower updates for large batches

      const token = localStorage.getItem('token');
      
      console.log(`📤 Uploading ${files.length} files to Atlas AI...`);
      
      const response = await axios.post(
        '/api/admin/universal-parse-and-import?dry_run=true',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`
          },
          timeout: 0, // NO TIMEOUT - Allow unlimited time for massive files
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const uploadPercent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              console.log(`📊 Upload progress: ${uploadPercent}%`);
              setProgress(Math.min(10 + (uploadPercent * 0.3), 40)); // Upload is 10-40%
            }
          }
        }
      );

      clearInterval(progressInterval);
      setProgress(100);

      console.log('✅ AI Analysis Result:', response.data);

      setPreviewData(response.data);
      setUploadStage('preview');
      
    } catch (error: any) {
      console.error('❌ Analysis error:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        data: error.response?.data,
        stack: error.stack
      });
      
      let errorMessage = 'AI analysis failed. Please try again.';
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMessage = `⏱️ Request timed out after 10 minutes. Processing ${files.length} files may take longer. Try uploading in batches of 50 files.`;
      } else if (error.response?.status === 413) {
        errorMessage = '📦 Files too large. Try uploading fewer files at once (max 50 files recommended).';
      } else if (error.response?.status === 500) {
        errorMessage = `🔧 Server error: ${error.response?.data?.detail || 'Backend processing failed'}`;
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (!error.response) {
        errorMessage = '🔌 Cannot reach server. Check if backend is running.';
      }
      
      console.error('📢 Showing error to user:', errorMessage);
      setError(errorMessage);
      setUploadStage('select');
      setProgress(0);
    }
  };

  const handleImport = async () => {
    if (files.length === 0) return;

    setUploadStage('importing');
    setError('');
    setProgress(10);

    const formData = new FormData();
    // Add all files to FormData
    files.forEach((file) => {
      formData.append('files', file);
    });

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 95));
      }, 1000);

      const token = localStorage.getItem('token');
      const response = await axios.post(
        `/api/admin/universal-parse-and-import?dry_run=false&min_confidence=${minConfidence}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`
          },
          timeout: 0, // NO TIMEOUT - Allow unlimited time for massive imports
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );

      clearInterval(progressInterval);
      setProgress(100);

      console.log('Import Result:', response.data);

      setImportResults(response.data);
      setUploadStage('complete');

    } catch (error: any) {
      console.error('Import error:', error);
      setError(error.response?.data?.detail || 'Import failed. Please try again.');
      setUploadStage('preview');
      setProgress(0);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setUploadStage('select');
    setPreviewData(null);
    setImportResults(null);
    setError('');
    setProgress(0);
    setCurrentFileIndex(0);
  };

  const getFileIcon = (filename?: string) => {
    if (!filename) return '📄';
    const ext = filename.split('.').pop()?.toLowerCase();
    const icons: Record<string, string> = {
      'csv': '📊', 'xlsx': '📊', 'xls': '📊',
      'pdf': '📄', 'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️',
      'docx': '📝', 'doc': '📝', 'txt': '📝', 'json': '{ }'
    };
    return icons[ext || ''] || '📄';
  };

  const getConfidenceColor = (confidence: string) => {
    const colors: Record<string, string> = {
      'high': 'bg-green-100 text-green-800 border-green-300',
      'medium': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'low': 'bg-red-100 text-red-800 border-red-300'
    };
    return colors[confidence] || colors['medium'];
  };

  const getConfidenceBadge = (confidence: string) => {
    const badges: Record<string, string> = {
      'high': '✅ High Confidence',
      'medium': '⚠️ Medium Confidence',
      'low': '❌ Low Confidence'
    };
    return badges[confidence] || badges['medium'];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto">
        
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🤖 Smart Bulk Upload with Atlas AI
          </h1>
          <p className="text-purple-200 text-lg">
            AI-powered property import with intelligent cleaning, context matching & organization
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500 text-white p-4 rounded-lg shadow-lg">
            <div className="flex items-center">
              <span className="text-2xl mr-3">⚠️</span>
              <div>
                <p className="font-semibold">Error</p>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          
          {uploadStage === 'select' && (
            <div className="p-12">
              <div className="text-center mb-8">
                <div className="inline-block p-6 bg-purple-100 rounded-full mb-4">
                  <svg className="w-16 h-16 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">Upload Property File</h2>
                <p className="text-gray-600 text-lg">
                  Any format • Messy data • AI will clean it
                </p>
              </div>

              <div className="mb-8 bg-purple-50 rounded-xl p-6">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <span className="text-xl mr-2">✨</span>
                  Supported Formats (Vision AI Powered)
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="flex items-center text-gray-700">
                    <span className="mr-2">📊</span> CSV, Excel
                  </div>
                  <div className="flex items-center text-gray-700">
                    <span className="mr-2">📄</span> PDF Documents
                  </div>
                  <div className="flex items-center text-gray-700">
                    <span className="mr-2">🖼️</span> Images, Screenshots
                  </div>
                  <div className="flex items-center text-gray-700">
                    <span className="mr-2">📝</span> Word Documents
                  </div>
                </div>
                <div className="mt-4 p-3 bg-indigo-50 rounded-lg">
                  <p className="text-sm text-indigo-700">
                    <strong>🧠 Context Intelligence:</strong> AI understands Dubai abbreviations (JVC, EP, T1), fuzzy matches your database, and auto-organizes everything!
                  </p>
                </div>
              </div>

              <div className="border-4 border-dashed border-purple-300 rounded-xl p-12 text-center hover:border-purple-500 transition-colors">
                <input
                  type="file"
                  id="fileInput"
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".csv,.xlsx,.xls,.pdf,.jpg,.jpeg,.png,.docx,.doc,.txt,.json"
                  multiple
                />
                <label
                  htmlFor="fileInput"
                  className="cursor-pointer"
                >
                  {files.length > 0 ? (
                    <div className="space-y-4">
                      <div className="text-6xl">📁</div>
                      <p className="text-xl font-semibold text-gray-800">
                        {files.length} {files.length === 1 ? 'File' : 'Files'} Selected
                      </p>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {files.map((file, index) => (
                          <div key={index} className="flex items-center justify-center gap-2 text-sm text-gray-600">
                            <span>{getFileIcon(file.name)}</span>
                            <span className="font-medium">{file.name}</span>
                            <span className="text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById('fileInput')?.click();
                        }}
                        className="text-purple-600 hover:text-purple-700 font-medium"
                      >
                        Change Files
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-6xl">📤</div>
                      <p className="text-xl font-semibold text-gray-800">
                        Click to choose files or drag & drop
                      </p>
                      <p className="text-gray-600">
                        Upload messy data in any format (multiple files supported)
                      </p>
                    </div>
                  )}
                </label>
              </div>

              {files.length > 0 && (
                <div className="mt-8 text-center">
                  <button
                    onClick={handleAnalyze}
                    className="px-12 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-lg font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                  >
                    🤖 Analyze {files.length} {files.length === 1 ? 'File' : 'Files'} with Atlas AI
                  </button>
                </div>
              )}
            </div>
          )}

          {uploadStage === 'analyzing' && (
            <div className="p-12">
              <div className="text-center">
                <div className="inline-block p-6 bg-purple-100 rounded-full mb-6 animate-pulse">
                  <svg className="w-16 h-16 text-purple-600 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  Atlas AI is analyzing {files.length} {files.length === 1 ? 'file' : 'files'}...
                </h2>
                <p className="text-gray-600 mb-4">
                  Reading, expanding abbreviations, fuzzy matching database, and organizing properties
                </p>
                {files.length > 50 && (
                  <p className="text-sm text-amber-600 font-semibold mb-8">
                    ⏱️ Processing {files.length} files may take 5-10 minutes. Please be patient...
                  </p>
                )}

                <div className="max-w-md mx-auto">
                  <div className="bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full transition-all duration-500 ease-out"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{progress}% complete</p>
                </div>

                <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-4 text-left max-w-4xl mx-auto">
                  <div className={`p-4 rounded-lg ${progress > 20 ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <div className="text-2xl mb-2">{progress > 20 ? '✅' : '⏳'}</div>
                    <p className="font-semibold text-sm">Reading file</p>
                    <p className="text-xs text-gray-500">Vision AI parsing</p>
                  </div>
                  <div className={`p-4 rounded-lg ${progress > 40 ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <div className="text-2xl mb-2">{progress > 40 ? '✅' : '⏳'}</div>
                    <p className="font-semibold text-sm">Extracting data</p>
                    <p className="text-xs text-gray-500">AI data extraction</p>
                  </div>
                  <div className={`p-4 rounded-lg ${progress > 60 ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <div className="text-2xl mb-2">{progress > 60 ? '✅' : '⏳'}</div>
                    <p className="font-semibold text-sm">Context matching</p>
                    <p className="text-xs text-gray-500">Database fuzzy match</p>
                  </div>
                  <div className={`p-4 rounded-lg ${progress > 80 ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <div className="text-2xl mb-2">{progress > 80 ? '✅' : '⏳'}</div>
                    <p className="font-semibold text-sm">Organizing</p>
                    <p className="text-xs text-gray-500">Hierarchical structure</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {uploadStage === 'preview' && previewData && (
            <div className="p-8">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  ✨ AI Analysis Complete
                </h2>
                <p className="text-gray-600">
                  Review the cleaned data before importing
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-blue-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {previewData.total_properties_found || previewData.properties_found || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Properties Found</div>
                </div>
                <div className="bg-purple-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {previewData.files_processed || previewData.files?.length || 1}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Files Processed</div>
                </div>
                <div className="bg-green-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {(() => {
                      if (previewData.files) {
                        return previewData.files.reduce((sum: number, f: any) => 
                          sum + (f.confidence_breakdown?.high || 0), 0);
                      }
                      return previewData.confidence_breakdown?.high || 0;
                    })()}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">High Confidence</div>
                </div>
                <div className="bg-yellow-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-yellow-600">
                    {(() => {
                      if (previewData.files) {
                        return previewData.files.reduce((sum: number, f: any) => 
                          sum + (f.confidence_breakdown?.medium || 0), 0);
                      }
                      return previewData.confidence_breakdown?.medium || 0;
                    })()}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Medium Confidence</div>
                </div>
              </div>

              <div className="mb-6 bg-gray-50 rounded-xl p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Minimum Confidence Level for Import:
                </label>
                <div className="flex gap-4">
                  {['high', 'medium', 'low'].map(level => (
                    <button
                      key={level}
                      onClick={() => setMinConfidence(level)}
                      className={`px-6 py-3 rounded-lg font-medium transition-all ${
                        minConfidence === level
                          ? 'bg-purple-600 text-white shadow-lg'
                          : 'bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  {minConfidence === 'high' && '✅ Only import properties AI is very confident about (database matches)'}
                  {minConfidence === 'medium' && '⚠️ Import high and medium confidence properties (recommended)'}
                  {minConfidence === 'low' && '⚡ Import all properties (may include uncertain data)'}
                </p>
              </div>

              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4">
                  Preview (first 10 properties from all files)
                </h3>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {(() => {
                    // Handle both single file and multi-file responses
                    let allProperties = [];
                    if (previewData.files && Array.isArray(previewData.files)) {
                      // Multi-file response
                      previewData.files.forEach((fileData: any) => {
                        if (fileData.properties_preview) {
                          allProperties.push(...fileData.properties_preview);
                        }
                      });
                    } else if (previewData.properties_preview) {
                      // Single file response (backwards compatibility)
                      allProperties = previewData.properties_preview;
                    }
                    return allProperties.slice(0, 10).map((property: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-2xl font-bold text-gray-400">#{property.row_number || idx + 1}</span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${getConfidenceColor(property.confidence)}`}>
                              {getConfidenceBadge(property.confidence)}
                            </span>
                          </div>
                          <h4 className="text-lg font-bold text-gray-800">
                            {property.developer} → {property.project} → {property.building || 'N/A'}
                          </h4>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-purple-600">
                            AED {property.asking_price?.toLocaleString() || '—'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {property.unit_type || 'N/A'} • {property.total_area || '—'} sqft
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
                        <div>
                          <span className="text-gray-500">Unit:</span>
                          <span className="ml-2 font-semibold">{property.unit_code || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Floor:</span>
                          <span className="ml-2 font-semibold">{property.floor ?? 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Bedrooms:</span>
                          <span className="ml-2 font-semibold">{property.bedrooms ?? 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">View:</span>
                          <span className="ml-2 font-semibold">{property.view || 'N/A'}</span>
                        </div>
                      </div>

                      {property.notes && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-xs text-gray-600">
                            <span className="font-semibold">🧠 AI Notes:</span> {property.notes}
                          </p>
                        </div>
                      )}
                    </div>
                    ))
                  })()}
                </div>
              </div>

              <div className="flex gap-4 justify-center">
                <button
                  onClick={handleReset}
                  className="px-8 py-4 bg-gray-200 text-gray-800 font-semibold rounded-xl hover:bg-gray-300 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  className="px-12 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-lg font-semibold rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                >
                  ✅ Import {previewData.total_properties_found || previewData.properties_found || 0} Properties
                </button>
              </div>
            </div>
          )}

          {uploadStage === 'importing' && (
            <div className="p-12">
              <div className="text-center">
                <div className="inline-block p-6 bg-green-100 rounded-full mb-6 animate-pulse">
                  <svg className="w-16 h-16 text-green-600 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  Importing properties...
                </h2>
                <p className="text-gray-600 mb-8">
                  Creating hierarchical structure and populating database
                </p>

                <div className="max-w-md mx-auto">
                  <div className="bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-green-600 to-emerald-600 h-full transition-all duration-500 ease-out"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{progress}% complete</p>
                </div>
              </div>
            </div>
          )}

          {uploadStage === 'complete' && importResults && (
            <div className="p-12">
              <div className="text-center mb-8">
                <div className="inline-block p-6 bg-green-100 rounded-full mb-6">
                  <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  🎉 Import Complete!
                </h2>
                <p className="text-gray-600">
                  Your properties have been successfully organized and imported
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-green-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {importResults.total_properties_imported || importResults.imported || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Properties Imported</div>
                </div>
                <div className="bg-purple-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {importResults.files_processed || importResults.files?.length || 1}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Files Processed</div>
                </div>
                <div className="bg-red-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-red-600">
                    {importResults.total_errors || importResults.errors || 0}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Errors</div>
                </div>
                <div className="bg-indigo-50 rounded-xl p-6 text-center">
                  <div className="text-3xl font-bold text-indigo-600">
                    {(() => {
                      const total = importResults.total_properties_imported || importResults.imported || 0;
                      const errors = importResults.total_errors || importResults.errors || 0;
                      const found = total + errors;
                      return found > 0 ? Math.round((total / found) * 100) + '%' : '100%';
                    })()}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">Success Rate</div>
                </div>
              </div>

              {importResults.context_matches && (
                <div className="mb-8 bg-indigo-50 rounded-xl p-6">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <span className="text-xl mr-2">🧠</span>
                    Context Intelligence Results
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Database Matches:</span>
                      <span className="font-bold text-indigo-600">{importResults.context_matches.database_matches || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Abbreviations Expanded:</span>
                      <span className="font-bold text-indigo-600">{importResults.context_matches.abbreviations_expanded || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Fuzzy Matches:</span>
                      <span className="font-bold text-indigo-600">{importResults.context_matches.fuzzy_matches || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Confidence Upgrades:</span>
                      <span className="font-bold text-indigo-600">{importResults.context_matches.confidence_upgrades || 0}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-4 justify-center">
                <button
                  onClick={handleReset}
                  className="px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all"
                >
                  Upload Another File
                </button>
                <button
                  onClick={() => window.location.href = '/admin/properties'}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all"
                >
                  View All Properties
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SmartBulkUpload;
