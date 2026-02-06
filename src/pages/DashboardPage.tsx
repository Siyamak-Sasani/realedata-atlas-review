import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { apiService } from '../services/api';
import { ContextualTip } from '../components/ContextualTip';
import { OnboardingTour } from '../components/OnboardingTour';
import type { TourStep } from '../components/OnboardingTour';
import { Building2, Home, TrendingUp, Sparkles, Download, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { getToken } from '../utils/auth';

export function DashboardPage() {
  const [showWipeDialog, setShowWipeDialog] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState('');
  const [isWiping, setIsWiping] = useState(false);

  const { data: stats, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => apiService.getDashboardStats(),
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    staleTime: 30000, // Consider data stale after 30 seconds
    refetchOnWindowFocus: true,
  });

  const handleExportSuspicious = async () => {
    try {
      const token = getToken();
      const response = await fetch('/api/v1/admin/suspicious-properties/export', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'suspicious_properties.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success('CSV downloaded successfully!');
    } catch (error) {
      toast.error('Export failed. Please try again.');
      console.error(error);
    }
  };

  const handleWipeProperties = async () => {
    if (wipeConfirmText !== 'CONFIRM WIPE') {
      toast.error('Please type "CONFIRM WIPE" to proceed');
      return;
    }
    
    setIsWiping(true);
    try {
      const token = getToken();
      const response = await fetch('/api/v1/admin/wipe-properties', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) throw new Error('Wipe failed');
      
      const data = await response.json();
      toast.success(`${data.message} - Deleted ${data.deleted_properties} properties.`);
      setShowWipeDialog(false);
      setWipeConfirmText('');
      window.location.reload(); // Refresh to update stats
    } catch (error) {
      toast.error('Wipe failed. Please try again.');
      console.error(error);
    } finally {
      setIsWiping(false);
    }
  };

  const tourSteps: TourStep[] = [
    {
      id: 'welcome',
      title: '👋 Welcome to UAE Property Hub!',
      description: 'This is your central command center for managing developers, listings, and analyzing your property portfolio.',
    },
    {
      id: 'stats',
      title: '📊 Quick Stats',
      description: 'Get an instant overview of your developers, listings, and system health. Click any card to dive deeper.',
      action: 'Click on any stat card to explore that section',
    },
    {
      id: 'ai-assistant',
      title: '🗺️ Atlas',
      description: 'Access Atlas, your AI property navigator, from the sidebar. Get property insights, market analysis, and business reports instantly.',
      action: 'Click "Chat" in the sidebar to start a conversation',
    },
    {
      id: 'quick-actions',
      title: '⚡ Quick Actions',
      description: 'Use these shortcuts to add developers, upload listings, or view analytics without navigating the menu.',
    },
    {
      id: 'business-overview',
      title: '📈 Business Overview',
      description: 'Check the Business Overview page for comprehensive analytics, developer rankings, and portfolio insights.',
      action: 'Click "Business Overview" in the sidebar when you\'re ready',
    },
  ];

  // Loading state with skeleton
  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold ai-gradient-text mb-2 sm:mb-3">AI Command Center</h1>
          <p className="text-slate-400 text-sm sm:text-base md:text-lg">Loading dashboard data...</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ai-card rounded-xl p-4 sm:p-6 min-h-[140px] sm:min-h-[160px] animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-700" />
              </div>
              <div className="h-8 bg-slate-700 rounded w-24 mb-2" />
              <div className="h-4 bg-slate-700/50 rounded w-32" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state with retry button
  if (isError) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold ai-gradient-text mb-2 sm:mb-3">AI Command Center</h1>
        </div>
        <div className="ai-card rounded-xl p-8 text-center max-w-md mx-auto">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Failed to Load Dashboard</h2>
          <p className="text-slate-400 mb-6">
            {error instanceof Error ? error.message : 'Unable to fetch dashboard statistics. The server may be temporarily busy.'}
          </p>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin' : ''}`} />
            {isFetching ? 'Retrying...' : 'Try Again'}
          </button>
        </div>
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Properties',
      value: stats?.property_counts?.total || 0,
      subtitle: `${stats?.property_counts?.available || 0} available`,
      icon: Home,
      gradient: 'from-emerald-500 to-teal-600',
      glowColor: 'rgba(16, 185, 129, 0.4)',
      link: '/listings',
    },
    {
      title: 'Registered Developers',
      value: stats?.entity_counts?.developers || 0,
      subtitle: 'All developers in system',
      icon: Building2,
      gradient: 'from-indigo-500 to-purple-600',
      glowColor: 'rgba(99, 102, 241, 0.4)',
      link: '/developers',
    },
    {
      title: 'Sold Properties',
      value: stats?.property_counts?.sold || 0,
      subtitle: `${stats?.property_counts?.reserved || 0} reserved`,
      icon: TrendingUp,
      gradient: 'from-purple-500 to-pink-600',
      glowColor: 'rgba(139, 92, 246, 0.4)',
      link: '/listings?status=sold',
    },
    {
      title: 'Recent Sales (7d)',
      value: stats?.recent_activity?.sales_last_7_days || 0,
      subtitle: `AED ${((stats?.recent_activity?.sales_value_last_7_days || 0) / 1000000).toFixed(1)}M`,
      icon: TrendingUp,
      gradient: 'from-orange-500 to-red-600',
      glowColor: 'rgba(249, 115, 22, 0.4)',
      link: '/business-overview',
    },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <OnboardingTour tourId="dashboard-welcome" steps={tourSteps} />
      
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold ai-gradient-text mb-2 sm:mb-3">AI Command Center</h1>
        <p className="text-slate-400 text-sm sm:text-base md:text-lg">Powered by advanced AI technology for UAE property intelligence</p>
      </div>

      <ContextualTip
        id="dashboard-ai-tip"
        type="tip"
        title="💡 Pro Tip: Use Atlas for Market Analysis"
        message="Ask Atlas for market trends, property comparisons, or business reports. It can analyze your entire portfolio and generate downloadable insights."
        position="top"
      />

      {/* Stats Grid - Mobile Optimized */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          const CardContent = (
            <div className="ai-card rounded-xl p-4 sm:p-6 group relative overflow-hidden min-h-[140px] sm:min-h-[160px] flex flex-col justify-between">
              <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-10 transition-opacity duration-300 pointer-events-none" 
                   style={{ background: `linear-gradient(135deg, ${card.glowColor}, transparent)` }} />
              
              <div className="relative z-10 flex flex-col h-full justify-between">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 flex-shrink-0`}
                       style={{ boxShadow: `0 8px 24px ${card.glowColor}` }}>
                    <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-white ai-icon-glow" />
                  </div>
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-shrink-0" />
                </div>
                <div className="flex flex-col">
                  <div className="text-3xl sm:text-4xl font-bold text-white mb-1 sm:mb-2 ai-gradient-text">
                    {card.value.toLocaleString()}
                  </div>
                  <div className="text-slate-400 font-medium text-sm sm:text-base">{card.title}</div>
                  {card.subtitle && (
                    <div className="text-slate-500 text-xs sm:text-sm mt-1">{card.subtitle}</div>
                  )}
                </div>
              </div>
            </div>
          );

          return card.link ? (
            <Link key={card.title} to={card.link} className="block">
              {CardContent}
            </Link>
          ) : (
            <div key={card.title}>{CardContent}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="ai-card rounded-xl p-4 sm:p-6">
          <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4">📊 Top Developers by Inventory</h2>
          <div className="space-y-2 sm:space-y-3">
            {stats?.top_developers && stats.top_developers.length > 0 ? (
              stats.top_developers.map((dev, idx) => (
                <div key={dev.name} className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:border-indigo-500/50 transition-colors">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="text-2xl font-bold text-slate-600">#{idx + 1}</span>
                    <div>
                      <div className="font-medium text-white text-sm sm:text-base">{dev.name}</div>
                      <div className="text-xs text-slate-400">{dev.sold_count} sold</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-indigo-400">{dev.property_count}</div>
                    <div className="text-xs text-slate-500">properties</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-slate-400 text-sm text-center py-4">No data available</div>
            )}
          </div>
        </div>

        <div className="ai-card rounded-xl p-4 sm:p-6">
          <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4">Quick Actions</h2>
          <div className="space-y-2 sm:space-y-3">
            <Link
              to="/developers"
              state={{ openAddModal: true }}
              className="w-full px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 text-sm font-medium text-left block transition-all duration-300 hover:scale-105 ai-glow-effect touch-manipulation"
            >
              + Add New Developer
            </Link>
            <Link
              to="/listings"
              className="w-full px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 text-sm font-medium text-left block transition-all duration-300 hover:scale-105 ai-glow-effect touch-manipulation"
            >
              + Upload Listings
            </Link>
            <Link
              to="/analytics"
              className="w-full px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 text-sm font-medium text-left block transition-all duration-300 hover:scale-105 ai-glow-effect touch-manipulation"
            >
              📊 View Analytics
            </Link>
          </div>
        </div>
      </div>

      {/* Data Quality Section */}
      <div className="mt-6 sm:mt-8">
        <div className="ai-card rounded-xl p-4 sm:p-6 border-2 border-red-500/30">
          <h2 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
            <span className="text-red-400">⚠️</span> Data Quality Management
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <button
              onClick={handleExportSuspicious}
              className="w-full px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 hover:scale-105"
            >
              <Download className="w-4 h-4" />
              Export Suspicious Properties (CSV)
            </button>
            <button
              onClick={() => setShowWipeDialog(true)}
              className="w-full px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 hover:scale-105"
            >
              <Trash2 className="w-4 h-4" />
              Wipe All Properties
            </button>
          </div>
        </div>
      </div>

      {/* Wipe Confirmation Dialog */}
      {showWipeDialog && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border-2 border-red-500 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Trash2 className="w-6 h-6 text-red-500" />
              Confirm Property Wipe
            </h3>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4">
              <p className="text-red-400 font-semibold mb-2">⚠️ WARNING: This action cannot be undone!</p>
              <p className="text-slate-300 text-sm">
                This will delete ALL {stats?.total_listings || 0} properties from the database. 
                Developers and projects will NOT be affected.
              </p>
            </div>
            <label className="block text-white font-medium mb-2">
              Type <span className="text-red-400 font-bold">CONFIRM WIPE</span> to proceed:
            </label>
            <input
              type="text"
              value={wipeConfirmText}
              onChange={(e) => setWipeConfirmText(e.target.value)}
              placeholder="CONFIRM WIPE"
              className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowWipeDialog(false);
                  setWipeConfirmText('');
                }}
                disabled={isWiping}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleWipeProperties}
                disabled={isWiping || wipeConfirmText !== 'CONFIRM WIPE'}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isWiping ? 'Wiping...' : 'Wipe All Properties'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
