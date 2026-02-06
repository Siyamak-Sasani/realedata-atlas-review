import { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle, CheckCircle, XCircle, MapPin, Home, DollarSign, Calendar } from 'lucide-react';
import { getToken } from '../utils/auth';

interface ProjectDetailsModalProps {
  projectId: number;
  projectName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface LocationAnalysis {
  primary_location: string;
  connectivity: string[];
  nearby_landmarks: string[];
}

interface UnitBreakdown {
  type: string;
  size: string;
  price: string;
}

interface PaymentStructure {
  down_payment: string;
  construction_phase: string;
  handover: string;
  post_handover: string;
}

interface ROIAnalysis {
  annual_roi: string;
  capital_appreciation: string;
  rental_yield: string;
}

interface ProjectDetails {
  project_id: number;
  project_name: string;
  location: string;
  status: string;
  executive_summary: string;
  location_analysis: LocationAnalysis;
  unit_breakdown: UnitBreakdown[];
  amenities: string[];
  payment_structure: PaymentStructure;
  investment_highlights: string[];
  roi_analysis: ROIAnalysis;
  validation_score: number;
  needs_review: boolean;
}

export function ProjectDetailsModal({
  projectId,
  projectName,
  isOpen,
  onClose
}: ProjectDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<ProjectDetails | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchProjectDetails();
    }
  }, [isOpen, projectId]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = getToken();
      const response = await fetch(
        `/api/v1/atlas/project/${projectId}/details`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to load project details');
      }

      const data = await response.json();

      if (data.success && data.details) {
        setDetails(data.details);
      } else {
        throw new Error(data.error || 'No details available');
      }
    } catch (err) {
      console.error('Error fetching project details:', err);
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

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'off-plan': 'bg-yellow-100 text-yellow-800',
      'ready': 'bg-green-100 text-green-800',
      'under-construction': 'bg-blue-100 text-blue-800',
      'completed': 'bg-gray-100 text-gray-800'
    };
    return statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-purple-600 to-purple-800 text-white">
          <div>
            <h2 className="text-2xl font-bold">Project Details</h2>
            <p className="text-purple-100 text-sm">AI-Generated Investment Analysis</p>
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
              <Loader2 className="w-12 h-12 text-purple-600 animate-spin mb-4" />
              <p className="text-gray-600">Generating AI analysis...</p>
              <p className="text-sm text-gray-500 mt-2">This may take 8-15 seconds</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 mb-1">Error Loading Details</h3>
                <p className="text-red-700">{error}</p>
                <button
                  onClick={fetchProjectDetails}
                  className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {details && !loading && !error && (
            <div className="space-y-6">
              {/* Project Header */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-purple-900 mb-2">
                      {details.project_name}
                    </h3>
                    <div className="flex items-center gap-3 mb-2">
                      <MapPin className="w-5 h-5 text-purple-700" />
                      <span className="text-purple-700 font-medium">{details.location}</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(details.status)}`}>
                      {details.status}
                    </span>
                  </div>
                  {getValidationBadge(details.validation_score)}
                </div>
              </div>

              {/* Executive Summary */}
              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="text-2xl">📋</span>
                  Executive Summary
                </h4>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {details.executive_summary}
                  </p>
                </div>
              </div>

              {/* Location Analysis */}
              {details.location_analysis && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <MapPin className="w-6 h-6 text-blue-600" />
                    Location & Connectivity
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {details.location_analysis.connectivity && details.location_analysis.connectivity.length > 0 && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h5 className="font-semibold text-blue-900 mb-2">Connectivity</h5>
                        <ul className="space-y-1">
                          {details.location_analysis.connectivity.map((item, idx) => (
                            <li key={idx} className="text-sm text-blue-800 flex items-start gap-2">
                              <span className="text-blue-600">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {details.location_analysis.nearby_landmarks && details.location_analysis.nearby_landmarks.length > 0 && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <h5 className="font-semibold text-green-900 mb-2">Nearby Landmarks</h5>
                        <ul className="space-y-1">
                          {details.location_analysis.nearby_landmarks.map((item, idx) => (
                            <li key={idx} className="text-sm text-green-800 flex items-start gap-2">
                              <span className="text-green-600">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Unit Breakdown */}
              {details.unit_breakdown && details.unit_breakdown.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Home className="w-6 h-6 text-purple-600" />
                    Unit Breakdown
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {details.unit_breakdown.map((unit, idx) => (
                      <div key={idx} className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                        <div className="font-semibold text-purple-900 mb-2">{unit.type}</div>
                        <div className="text-sm text-purple-700">
                          <div>Size: {unit.size}</div>
                          <div className="font-medium text-purple-900 mt-1">{unit.price}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Amenities */}
              {details.amenities && details.amenities.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">🏊</span>
                    Amenities & Features
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {details.amenities.map((amenity, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <span className="text-green-600">✓</span>
                        <span className="text-gray-800 text-sm">{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Structure */}
              {details.payment_structure && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <DollarSign className="w-6 h-6 text-green-600" />
                    Payment Structure
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                      <div className="text-sm text-orange-700 mb-1">Down Payment</div>
                      <div className="text-2xl font-bold text-orange-900">{details.payment_structure.down_payment}</div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                      <div className="text-sm text-blue-700 mb-1">Construction</div>
                      <div className="text-2xl font-bold text-blue-900">{details.payment_structure.construction_phase}</div>
                    </div>
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                      <div className="text-sm text-purple-700 mb-1">Handover</div>
                      <div className="text-2xl font-bold text-purple-900">{details.payment_structure.handover}</div>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                      <div className="text-sm text-green-700 mb-1">Post-Handover</div>
                      <div className="text-2xl font-bold text-green-900">{details.payment_structure.post_handover}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Investment Highlights */}
              {details.investment_highlights && details.investment_highlights.length > 0 && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">💎</span>
                    Investment Highlights
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {details.investment_highlights.map((highlight, idx) => (
                      <div
                        key={idx}
                        className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3"
                      >
                        <span className="text-yellow-600 flex-shrink-0">✓</span>
                        <span className="text-gray-800">{highlight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ROI Analysis */}
              {details.roi_analysis && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="text-2xl">📈</span>
                    ROI Analysis
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {details.roi_analysis.annual_roi && (
                      <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
                        <div className="text-sm text-green-700 mb-1">Annual ROI</div>
                        <div className="text-2xl font-bold text-green-900">{details.roi_analysis.annual_roi}</div>
                      </div>
                    )}
                    {details.roi_analysis.capital_appreciation && (
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                        <div className="text-sm text-blue-700 mb-1">Capital Appreciation</div>
                        <div className="text-2xl font-bold text-blue-900">{details.roi_analysis.capital_appreciation}</div>
                      </div>
                    )}
                    {details.roi_analysis.rental_yield && (
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-4">
                        <div className="text-sm text-purple-700 mb-1">Rental Yield</div>
                        <div className="text-2xl font-bold text-purple-900">{details.roi_analysis.rental_yield}</div>
                      </div>
                    )}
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
                      This report has a validation score below 7.0 and may benefit from manual review and data enrichment.
                    </p>
                  </div>
                </div>
              )}

              {/* Footer Note */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-800">
                  <strong>Note:</strong> This analysis was generated using AI-powered analysis of project data and documents.
                  ROI figures are estimates based on available data and market conditions. Always conduct your own due diligence.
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
