import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ContextualTip } from '../components/ContextualTip';
import { getToken } from '../utils/auth';

interface PreviewData {
  filename: string;
  total_rows: number;
  headers: string[];
  preview: any[];
  suggested_mappings: {
    mappings: Record<string, {
      maps_to: string;
      transformation: string;
      confidence: number;
      notes: string;
    }>;
    missing_fields: string[];
    warnings: string[];
  };
  saved_mappings: any[];
}

export default function FlexibleUpload() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<'upload' | 'map' | 'confirm'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [mappings, setMappings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const token = getToken();
      const response = await fetch(`/api/v1/admin/developers/${id}/upload-preview`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (!response.ok) throw new Error('Preview failed');
      
      const data = await response.json();
      setPreviewData(data);
      
      const suggestedMappings = data.suggested_mappings?.mappings || {};
      setMappings(suggestedMappings);
      setStep('map');
    } catch (error) {
      console.error('Preview failed:', error);
      toast.error('Preview failed. Check console for details.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleMapping = (csvColumn: string, dbField: string, transformation = 'direct') => {
    if (!dbField) {
      const newMappings = {...mappings};
      delete newMappings[csvColumn];
      setMappings(newMappings);
    } else {
      setMappings({
        ...mappings,
        [csvColumn]: { maps_to: dbField, transformation }
      });
    }
  };
  
  const handleUpload = async (saveMappingAs: string | null = null) => {
    if (!file) return;
    
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mapping', JSON.stringify(mappings));
      if (saveMappingAs) formData.append('save_mapping_as', saveMappingAs);
      
      const token = getToken();
      const response = await fetch(`/api/v1/admin/developers/${id}/upload-with-mapping`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      const result = await response.json();
      setUploadResult(result);
      setStep('confirm');
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed. Check console for details.');
    } finally {
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Processing...</div>
      </div>
    );
  }
  
  if (step === 'upload') {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-blue-600">Admin</Link>
          <span>›</span>
          <Link to="/developers" className="hover:text-blue-600">Developers</Link>
          <span>›</span>
          <Link to={`/developers/${id}`} className="hover:text-blue-600">Developer</Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Import Properties</span>
        </div>

        <div className="bg-white rounded-lg shadow p-8">
          <h1 className="text-3xl font-bold mb-2">Import Properties</h1>
          <p className="text-gray-600 mb-8">Upload CSV, Excel, PDF files, or images to import properties with intelligent column mapping</p>
          
          <ContextualTip
            id="upload-ai-mapping"
            type="info"
            title="🤖 AI-Powered Column Mapping"
            message="Our AI automatically detects and maps your columns to the correct fields. It handles different formats, naming conventions, and even suggests data transformations."
          />
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
            <div className="mb-4 text-6xl">📄</div>
            <input 
              type="file" 
              accept=".csv,.xlsx,.xls,.pdf,.jpg,.jpeg,.png,.gif,.webp" 
              onChange={handleFileSelect}
              multiple
              className="block mx-auto mb-4 text-sm text-gray-500
                file:mr-4 file:py-3 file:px-6
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-600 file:text-white
                hover:file:bg-blue-700
                cursor-pointer"
            />
            <p className="text-sm text-gray-500">Click to select CSV, Excel, PDF, or image files (multiple files supported)</p>
          </div>
          
          <div className="mt-8 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold mb-2">💡 Smart Features</h3>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• AI-powered column detection</li>
              <li>• Automatic data parsing (bedrooms from "2BR", prices from "AED 1,000,000")</li>
              <li>• PDF text extraction for property data</li>
              <li>• Image upload and sorting for properties</li>
              <li>• Save mapping templates for reuse</li>
              <li>• Preview before import</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }
  
  if (step === 'map' && previewData) {
    const applySavedMapping = (savedMapping: any) => {
      try {
        const template = JSON.parse(savedMapping.field_mappings);
        setMappings(template);
      } catch (error) {
        console.error('Failed to load template:', error);
        toast.error('Failed to load template');
      }
    };
    
    return (
      <div className="max-w-6xl mx-auto p-8">
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-blue-600">Admin</Link>
          <span>›</span>
          <Link to="/developers" className="hover:text-blue-600">Developers</Link>
          <span>›</span>
          <Link to={`/developers/${id}`} className="hover:text-blue-600">Developer</Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Map Columns</span>
        </div>

        <div className="bg-white rounded-lg shadow p-8">
          <h1 className="text-3xl font-bold mb-2">Map Columns</h1>
          <p className="text-gray-600 mb-6">
            File: <span className="font-medium">{previewData.filename}</span> ({previewData.total_rows} rows)
          </p>
          
          {previewData.saved_mappings && previewData.saved_mappings.length > 0 && (
            <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <h3 className="font-semibold mb-2">📋 Saved Mapping Templates</h3>
              <p className="text-sm text-gray-600 mb-3">Load a previously saved mapping to speed up the process</p>
              <div className="flex gap-2 flex-wrap">
                {previewData.saved_mappings.map((template: any) => (
                  <button
                    key={template.id}
                    onClick={() => applySavedMapping(template)}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm"
                  >
                    {template.mapping_name}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <div className="space-y-3 mb-8">
            {previewData.headers.map(header => {
              const mapping = mappings[header];
              const suggestion = previewData.suggested_mappings?.mappings?.[header];
              
              return (
                <div key={header} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex gap-4 items-center mb-2">
                    <span className="font-medium w-48 text-sm">{header}</span>
                    <span className="text-gray-400">→</span>
                    <select
                      value={mapping?.maps_to || ''}
                      onChange={(e) => handleMapping(header, e.target.value, mapping?.transformation)}
                      className="border p-2 rounded flex-1 text-sm"
                    >
                      <option value="">Skip this column</option>
                      <option value="property_name">Property Name</option>
                      <option value="location">Location</option>
                      <option value="bedrooms">Bedrooms</option>
                      <option value="bathrooms">Bathrooms</option>
                      <option value="price_aed">Price (AED)</option>
                      <option value="area_sqft">Area (sqft)</option>
                      <option value="property_type">Property Type</option>
                      <option value="status">Status</option>
                      <option value="furnishing">Furnishing</option>
                      <option value="handover_date">Handover Date</option>
                    </select>
                    
                    {(mapping?.maps_to === 'bedrooms' || mapping?.maps_to === 'bathrooms' || mapping?.maps_to === 'price_aed' || mapping?.maps_to === 'area_sqft') && (
                      <select
                        value={mapping?.transformation || 'direct'}
                        onChange={(e) => handleMapping(header, mapping.maps_to, e.target.value)}
                        className="border p-2 rounded text-sm"
                      >
                        <option value="direct">Use directly</option>
                        <option value="parse_bedrooms">Parse from text</option>
                        <option value="parse_numeric">Extract number</option>
                      </select>
                    )}
                  </div>
                  
                  <div className="flex gap-4 text-xs">
                    <div className="text-gray-600">
                      Sample: <span className="font-mono bg-white px-2 py-1 rounded">{previewData.preview[0]?.[header]}</span>
                    </div>
                    {suggestion && (
                      <div className="text-blue-600">
                        AI: {suggestion.notes} ({Math.round(suggestion.confidence * 100)}% confidence)
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={() => setStep('upload')}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              ← Back
            </button>
            <button
              onClick={() => handleUpload()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Import Now
            </button>
            <button
              onClick={() => {
                const name = prompt('Save this mapping template as:');
                if (name) handleUpload(name);
              }}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Import & Save Mapping
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  if (step === 'confirm' && uploadResult) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-white rounded-lg shadow p-8">
          <h1 className="text-3xl font-bold mb-4">✅ Import Complete!</h1>
          
          <div className="space-y-2 mb-6">
            <p className="text-lg">✓ {uploadResult.stats.inserted} properties added</p>
            {uploadResult.stats.auto_assigned > 0 && (
              <p className="text-blue-600">🤖 {uploadResult.stats.auto_assigned} auto-assigned to projects</p>
            )}
            {uploadResult.stats.needs_review > 0 && (
              <p className="text-yellow-600">⚠️ {uploadResult.stats.needs_review} need manual project assignment</p>
            )}
            <p className="text-gray-600">⊘ {uploadResult.stats.duplicates} duplicates skipped</p>
            {uploadResult.stats.errors && uploadResult.stats.errors.length > 0 && (
              <p className="text-red-600">❌ {uploadResult.stats.errors.length} errors</p>
            )}
          </div>
          
          <div className="flex gap-3">
            <Link
              to={`/developers/${id}`}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Back to Developer
            </Link>
            {uploadResult.stats.needs_review > 0 && (
              <Link
                to={`/developers/${id}/unassigned`}
                className="px-6 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                Review Unassigned Properties
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }
  
  return null;
}
