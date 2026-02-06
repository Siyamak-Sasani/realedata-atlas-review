import React from 'react';

interface ScoreCardProps {
  score: {
    total_score: number;
    score_tier: string;
    budget_score?: number;
    location_score?: number;
    price_sqft_score?: number;
    size_score?: number;
    developer_score?: number;
    condition_score?: number;
    rental_yield_score?: number;
    appreciation_score?: number;
    score_details?: string[];
  } | null;
  loading?: boolean;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ score, loading = false }) => {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-4 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
      </div>
    );
  }

  if (!score) {
    return (
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
        <p className="text-sm text-gray-500">Investment score not calculated</p>
      </div>
    );
  }

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'Excellent':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'Good':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'Fair':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'Poor':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 55) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-700">Investment Score</h3>
        <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${getTierColor(score.score_tier)}`}>
          {score.score_tier}
        </span>
      </div>

      <div className="mb-4">
        <div className="flex items-baseline gap-2">
          <span className={`text-4xl font-bold ${getScoreColor(score.total_score)}`}>
            {score.total_score}
          </span>
          <span className="text-gray-500 text-sm">/ 100</span>
        </div>
      </div>

      {(score.budget_score || score.location_score || score.price_sqft_score) && (
        <div className="space-y-2 mb-3">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Score Breakdown</div>
          
          {score.budget_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Budget Alignment</span>
              <span className="text-xs font-semibold">{score.budget_score}/20</span>
            </div>
          )}
          
          {score.location_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Location Quality</span>
              <span className="text-xs font-semibold">{score.location_score}/20</span>
            </div>
          )}
          
          {score.price_sqft_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Price per Sq Ft</span>
              <span className="text-xs font-semibold">{score.price_sqft_score}/15</span>
            </div>
          )}
          
          {score.size_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Size Appropriateness</span>
              <span className="text-xs font-semibold">{score.size_score}/10</span>
            </div>
          )}
          
          {score.developer_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Developer Reputation</span>
              <span className="text-xs font-semibold">{score.developer_score}/10</span>
            </div>
          )}
          
          {score.condition_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Age & Condition</span>
              <span className="text-xs font-semibold">{score.condition_score}/10</span>
            </div>
          )}
          
          {score.rental_yield_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Rental Yield</span>
              <span className="text-xs font-semibold">{score.rental_yield_score}/10</span>
            </div>
          )}
          
          {score.appreciation_score !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Appreciation</span>
              <span className="text-xs font-semibold">{score.appreciation_score}/5</span>
            </div>
          )}
        </div>
      )}

      {score.score_details && score.score_details.length > 0 && (
        <div className="pt-3 border-t border-gray-100">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Key Insights</div>
          <ul className="space-y-1">
            {score.score_details.slice(0, 3).map((detail, idx) => (
              <li key={idx} className="text-xs text-gray-600 flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
