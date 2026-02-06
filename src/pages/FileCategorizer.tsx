import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getToken } from '../utils/auth';

interface CategoryResult {
  raw: string;
  normalized: string;
  type: string;
  confidence: number;
  status: string;
}

interface SortingBankCategory {
  id: number;
  standardized_category: string;
  synonyms: string[];
  category_type: string;
  usage_count: number;
  confidence_score: number;
}

export default function FileCategorizer() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [sortingBank, setSortingBank] = useState<SortingBankCategory[]>([]);
  const [showBank, setShowBank] = useState(false);

  const fetchSortingBank = async () => {
    try {
      const token = getToken();
      const response = await fetch('/api/v1/admin/sorting-bank', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSortingBank(data.categories);
        setShowBank(true);
      }
    } catch (error) {
      console.error('Failed to fetch sorting bank:', error);
      toast.error('Failed to load Sorting Bank');
    }
  };

  const handleFileUpload = async () => {
    if (!file) return;

    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = getToken();
      const response = await fetch('/api/v1/admin/categorize-file', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) throw new Error('Categorization failed');

      const data = await response.json();
      setResults(data.results);
      
      // Refresh sorting bank after categorization
      await fetchSortingBank();
    } catch (error) {
      console.error('Categorization failed:', error);
      toast.error('Categorization failed. Check console for details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-8">
      <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
        <Link to="/" className="hover:text-blue-600">Admin</Link>
        <span>›</span>
        <span className="text-gray-900 font-medium">File Categorizer</span>
      </div>

      <div className="bg-white rounded-lg shadow p-8 mb-6">
        <h1 className="text-3xl font-bold mb-2">Smart File Categorization</h1>
        <p className="text-gray-600 mb-8">
          Upload any file (CSV, Excel, PDF, TXT, DOCX) to extract and normalize categories using AI. The system learns from every file!
        </p>

        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center mb-4">
          <div className="mb-4 text-6xl">📂</div>
          <input 
            type="file" 
            accept=".csv,.xlsx,.xls,.pdf,.txt,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block mx-auto mb-4 text-sm text-gray-500
              file:mr-4 file:py-3 file:px-6
              file:rounded-lg file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-600 file:text-white
              hover:file:bg-blue-700"
          />
          {file && (
            <p className="text-sm text-gray-600 mb-4">
              Selected: <span className="font-medium">{file.name}</span> ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleFileUpload}
            disabled={!file || loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium"
          >
            {loading ? '⚙️ Processing...' : '🎯 Categorize File'}
          </button>
          
          <button
            onClick={fetchSortingBank}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
          >
            📚 View Sorting Bank
          </button>
        </div>
      </div>

      {results && (
        <div className="bg-white rounded-lg shadow p-8 mb-6">
          <h2 className="text-2xl font-bold mb-4">📊 Categorization Results</h2>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{results.raw_categories.length}</div>
              <div className="text-sm text-gray-600">Categories Found</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{results.new_categories_added.length}</div>
              <div className="text-sm text-gray-600">New to Bank</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {results.normalized_categories.filter((c: any) => c.status === 'matched_existing').length}
              </div>
              <div className="text-sm text-gray-600">Matched Existing</div>
            </div>
          </div>

          <h3 className="font-bold mb-3">✨ Normalized Categories:</h3>
          <div className="space-y-2">
            {results.normalized_categories.map((cat: CategoryResult, idx: number) => (
              <div key={idx} className={`p-3 rounded-lg ${cat.status === 'new_category' ? 'bg-green-50' : 'bg-blue-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-gray-600 font-mono text-sm">{cat.raw}</span>
                    <span className="mx-2">→</span>
                    <span className="font-bold text-gray-900">{cat.normalized}</span>
                    <span className="ml-2 text-xs bg-gray-200 px-2 py-1 rounded">{cat.type}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {(cat.confidence * 100).toFixed(0)}% confident
                    </span>
                    <span className="text-lg">
                      {cat.status === 'new_category' ? '🆕' : '✓'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showBank && sortingBank.length > 0 && (
        <div className="bg-white rounded-lg shadow p-8">
          <h2 className="text-2xl font-bold mb-4">📚 Sorting Bank ({sortingBank.length} categories)</h2>
          <p className="text-gray-600 mb-6">
            The system learns from every file. Categories with more usage are shown first.
          </p>

          <div className="space-y-2">
            {sortingBank.map((cat) => (
              <div key={cat.id} className="p-4 border rounded-lg hover:bg-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-bold text-gray-900">{cat.standardized_category}</span>
                    <span className="ml-2 text-xs bg-blue-100 px-2 py-1 rounded">{cat.category_type}</span>
                    <span className="ml-2 text-xs bg-gray-200 px-2 py-1 rounded">
                      Used {cat.usage_count}x
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {(cat.confidence_score * 100).toFixed(0)}% confidence
                  </div>
                </div>
                {cat.synonyms.length > 0 && (
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Synonyms:</span> {cat.synonyms.join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
