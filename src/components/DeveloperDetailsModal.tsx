import { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { getToken } from '../utils/auth';

interface DeveloperDetailsModalProps {
  developerId: number;
  developerName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface DeveloperDetails {
  developer_id: number;
  developer_name: string;
  tier: number;
  company_profile: string;
  track_record: string;
  portfolio_value: string;
  awards: Array<{
    year: string;
    award: string;
    category: string;
  }>;
  investment_strengths: string[];
  validation_score: number;
  needs_review: boolean;
  cache_status?: 'cached' | 'generated' | 'basic';
  generated_at?: string | null;
}

export function DeveloperDetailsModal({
  developerId,
  developerName,
  isOpen,
  onClose
}: DeveloperDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<DeveloperDetails | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchDeveloperDetails();
    }
  }, [isOpen, developerId]);

  const fetchDeveloperDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = getToken();
      const response = await fetch(
        `/api/v1/atlas/developer/${developerId}/details`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to load developer details');
      }

      const data = await response.json();

      if (data.success && data.details) {
        setDetails(data.details);
      } else {
        throw new Error(data.error || 'No details available');
      }
    } catch (err) {
      console.error('Error fetching developer details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load details');
    } finally {
      setLoading(false);
    }
  };

  const getValidationBadge = (score: number) => {
    if (score >= 9) {
      return (
        <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-lg">
          <CheckCircle className="w-5 h-5" />
          <div>
            <div className="font-semibold">Excellent Quality</div>
            <div className="text-sm">{score.toFixed(1)}/10</div>
          </div>
        </div>
      );
    } else if (score >= 7) {
      return (
        <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-800 rounded-lg">
          <CheckCircle className="w-5 h-5" />
          <div>
            <div className="font-semibold">Good Quality</div>
            <div className="text-sm">{score.toFixed(1)}/10</div>
          </div>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg">
          <AlertCircle className="w-5 h-5" />
          <div>
            <div className="font-semibold">Needs Review</div>
            <div className="text-sm">{score.toFixed(1)}/10</div>
          </div>
        </div>
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-600 to-blue-800 text-white">
          <div>
            <h2 className="text-2xl font-bold">Developer Details</h2>
            <p className="text-blue-100 text-sm">AI-Generated Comprehensive Report</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
              <p className="text-gray-600">Generating AI report...</p>
              <p className="text-sm text-gray-500 mt-2">This may take 5-10 seconds</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 mb-1">Error Loading Details</h3>
                <p className="text-red-700">{error}</p>
                <button
                  onClick={fetchDeveloperDetails}
                  className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {details && !loading && !error && (
            <div className="space-y-6">
              {/* Basic Report Notice */}
              {details.cache_status === 'basic' && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-amber-900 mb-1">Basic Report</h4>
                    <p className="text-amber-800 text-sm">
                      This is a basic report generated from available data. For a comprehensive AI-powered analysis,
                      request an admin to generate the full report.
                    </p>
                  </div>
                </div>
              )}

              {/* Developer Header */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-blue-900 mb-2">
                      {details.developer_name}
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-blue-600 text-white rounded-full text-sm font-medium">
                        Tier {details.tier}
                      </span>
                      {details.portfolio_value && (
                        <span className="px-3 py-1 bg-green-600 text-white rounded-full text-sm font-medium">
                          {details.portfolio_value}
                        </span>
                      )}
                    </div>
                  </div>
                  {getValidationBadge(details.validation_score)}
                </div>
              </div>

              {/* Company Profile */}
              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="text-2xl">🏢</span>
                  Company Profile
                </h4>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {details.company_profile}
                  </p>
                </div>
              </div>

              {/* Track Record */}
              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="text-2xl">📊</span>
                  Track Record
                </h4>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {details.track_record}
                  </p>
                </div>
              </div>

              {/* Investment Strengths */}
              {details.investment_strengths && details.investment_strengths.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">💪</span>
                    Investment Strengths
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {details.investment_strengths.map((strength, idx) => (
                      <div
                        key={idx}
                        className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3"
                      >
                        <span className="text-green-600 flex-shrink-0">✓</span>
                        <span className="text-gray-800">{strength}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Awards */}
              {details.awards && details.awards.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">🏆</span>
                    Awards & Recognition
                  </h4>
                  <div className="space-y-2">
                    {details.awards.map((award, idx) => (
                      <div
                        key={idx}
                        className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold text-gray-900">{award.award}</div>
                            <div className="text-sm text-gray-600">{award.category}</div>
                          </div>
                          <span className="text-sm font-semibold text-yellow-700 bg-yellow-200 px-3 py-1 rounded-full">
                            {award.year}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Needs Review Warning */}
              {details.needs_review && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-yellow-900 mb-1">Manual Review Recommended</h4>
                    <p className="text-yellow-800 text-sm">
                      This report has a validation score below 7.0 and may benefit from manual review and enrichment.
                    </p>
                  </div>
                </div>
              )}

              {/* Footer Note */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> This report was generated using AI-powered analysis of developer data and documents.
                  For the most accurate and up-to-date information, please verify details directly with the developer.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
