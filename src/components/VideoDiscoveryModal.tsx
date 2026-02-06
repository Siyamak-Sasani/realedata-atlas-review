import React, { useState } from 'react';
import { X, Video, ExternalLink, Search, Play, TrendingUp, Home, MapPin, Loader2 } from 'lucide-react';
import { getToken } from '../utils/auth';

interface VideoRecommendation {
  id: string;
  title: string;
  search_query: string;
  category: string;
  description: string;
  relevance_score: number;
  youtube_search_url: string;
  rank: number;
}

interface VideoDiscoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: {
    type: 'property' | 'developer' | 'location' | 'project';
    property_id?: string;
    developer_id?: number;
    location?: string;
    project_name?: string;
  };
  title: string;
}

export const VideoDiscoveryModal: React.FC<VideoDiscoveryModalProps> = ({
  isOpen,
  onClose,
  context,
  title
}) => {
  const [videos, setVideos] = useState<VideoRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contextInfo, setContextInfo] = useState<any>(null);

  React.useEffect(() => {
    if (isOpen) {
      discoverVideos();
    }
  }, [isOpen]);

  const discoverVideos = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = getToken();
      const response = await fetch('/api/v1/admin/video-discovery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(context)
      });

      if (!response.ok) {
        throw new Error('Failed to discover videos');
      }

      const data = await response.json();
      setVideos(data.videos || []);
      setContextInfo(data.context || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to discover videos');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'property_tour': return <Home size={16} />;
      case 'developer_showcase': return <TrendingUp size={16} />;
      case 'area_guide': return <MapPin size={16} />;
      case 'investment_analysis': return <TrendingUp size={16} />;
      case 'living_vlog': return <Video size={16} />;
      default: return <Play size={16} />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'property_tour': return 'bg-blue-100 text-blue-700';
      case 'developer_showcase': return 'bg-purple-100 text-purple-700';
      case 'area_guide': return 'bg-green-100 text-green-700';
      case 'investment_analysis': return 'bg-orange-100 text-orange-700';
      case 'living_vlog': return 'bg-pink-100 text-pink-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-gray-600';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Video size={28} />
            <div>
              <h2 className="text-2xl font-bold">Video Discovery</h2>
              <p className="text-red-100 text-sm">{title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-red-800 p-2 rounded-lg transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-red-600" size={40} />
              <p className="ml-3 text-gray-600">Discovering videos with AI...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
              <p className="font-semibold">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && contextInfo && (
            <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-2">🎯 Search Context</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {contextInfo.building && (
                  <p><strong>Building:</strong> {contextInfo.building}</p>
                )}
                {contextInfo.location && (
                  <p><strong>Location:</strong> {contextInfo.location}</p>
                )}
                {contextInfo.developer && (
                  <p><strong>Developer:</strong> {contextInfo.developer}</p>
                )}
                {contextInfo.project && (
                  <p><strong>Project:</strong> {contextInfo.project}</p>
                )}
              </div>
            </div>
          )}

          {!loading && !error && videos.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  🎥 Recommended Videos ({videos.length})
                </h3>
                <p className="text-sm text-gray-600">AI-powered recommendations</p>
              </div>

              {videos.map((video) => (
                <div
                  key={video.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-red-300 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-medium">
                          #{video.rank}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${getCategoryColor(video.category)}`}>
                          {getCategoryIcon(video.category)}
                          {video.category.replace('_', ' ')}
                        </span>
                        <span className={`text-xs font-semibold ${getRelevanceColor(video.relevance_score)}`}>
                          {Math.round(video.relevance_score * 100)}% match
                        </span>
                      </div>
                      
                      <h4 className="font-semibold text-gray-800 mb-1">{video.title}</h4>
                      <p className="text-sm text-gray-600 mb-3">{video.description}</p>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Search size={14} />
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {video.search_query}
                        </code>
                      </div>
                    </div>

                    <a
                      href={video.youtube_search_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-shrink-0 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                    >
                      <Play size={16} />
                      Search on YouTube
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && videos.length === 0 && (
            <div className="text-center py-12">
              <Video size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No video recommendations found</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex justify-between items-center">
          <p className="text-xs text-gray-500">
            💡 Powered by Claude AI (Anthropic)
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
