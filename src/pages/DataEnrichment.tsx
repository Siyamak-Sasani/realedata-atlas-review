import { useState, useEffect } from 'react';
import { DollarSign, Calendar, MapPin, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface DataStats {
  total_properties: number;
  roi_count: number;
  handover_count: number;
  geocoded_count: number;
  geocoded_percentage: number;
}

interface TaskStatus {
  task_id: string;
  status: string;
  progress?: number;
  estimated_time?: string;
}

interface QualityReport {
  total_properties: number;
  completeness: {
    [key: string]: {
      count: number;
      percentage: number;
    };
  };
}

export default function DataEnrichment() {
  const [stats, setStats] = useState<DataStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingROI, setProcessingROI] = useState(false);
  const [processingHandover, setProcessingHandover] = useState(false);
  const [processingGeocode, setProcessingGeocode] = useState(false);
  const [geocodeTask, setGeocodeTask] = useState<TaskStatus | null>(null);
  const [showQualityModal, setShowQualityModal] = useState(false);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);
  const [loadingQuality, setLoadingQuality] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get('/api/v1/admin/stats/enrichment', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setStats({
        total_properties: 0,
        roi_count: 0,
        handover_count: 0,
        geocoded_count: 0,
        geocoded_percentage: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateROI = async () => {
    console.log('Starting ROI calculation...');
    setProcessingROI(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Not authenticated. Please log in again.');
        return;
      }
      const { data } = await axios.post(
        '/api/v1/admin/calculate-all-roi',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('ROI calculation result:', data);
      toast.success(`✅ ROI calculated for ${data.properties_updated || 0} properties!`);
      await fetchStats();
    } catch (error: any) {
      console.error('ROI calculation error:', error);
      toast.error(error.response?.data?.detail || 'Failed to calculate ROI');
    } finally {
      setProcessingROI(false);
    }
  };

  const extractHandoverDates = async () => {
    console.log('Starting handover date extraction...');
    setProcessingHandover(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Not authenticated. Please log in again.');
        return;
      }
      const { data } = await axios.post(
        '/api/v1/admin/extract-handover-dates',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Handover extraction result:', data);
      toast.success(`✅ Extracted handover dates for ${data.properties_updated || 0} properties!`);
      await fetchStats();
    } catch (error: any) {
      console.error('Handover extraction error:', error);
      toast.error(error.response?.data?.detail || 'Failed to extract handover dates');
    } finally {
      setProcessingHandover(false);
    }
  };

  const startGeocoding = async () => {
    setProcessingGeocode(true);
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.post(
        '/api/v1/admin/start-geocoding-batch',
        { batch_size: 100 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setGeocodeTask({
        task_id: data.task_id,
        status: 'running',
        estimated_time: data.estimated_time
      });
      
      toast.success(`🚀 Geocoding started! Task ID: ${data.task_id}`);
      
      setTimeout(() => fetchStats(), 5000);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to start geocoding');
    } finally {
      setProcessingGeocode(false);
    }
  };

  const checkGeocodeProgress = async () => {
    if (!geocodeTask?.task_id) return;
    
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get(
        `/api/v1/admin/tasks/${geocodeTask.task_id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setGeocodeTask({
        task_id: geocodeTask.task_id,
        status: data.status,
        progress: data.progress
      });
      
      if (data.status === 'completed') {
        toast.success('✅ Geocoding completed!');
        await fetchStats();
      }
    } catch (error: any) {
      if (error.response?.status === 404) {
        toast.error('Task not found or already completed');
        setGeocodeTask(null);
      }
    }
  };

  const runQualityCheck = async () => {
    console.log('Starting quality check...');
    setLoadingQuality(true);
    setShowQualityModal(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Not authenticated. Please log in again.');
        setShowQualityModal(false);
        return;
      }
      const { data } = await axios.get(
        '/api/v1/admin/quality/check',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Quality check result:', data);
      setQualityReport(data);
    } catch (error: any) {
      console.error('Quality check error:', error);
      toast.error(error.response?.data?.detail || 'Failed to run quality check');
      setShowQualityModal(false);
    } finally {
      setLoadingQuality(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Data Enrichment Center</h1>
        <p className="text-slate-300">Enhance property data quality with automated tools</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-7xl">
        {/* Card 1: Calculate ROI */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:border-indigo-400/50 transition-all">
          <div className="flex items-start justify-between mb-4">
            <div className="bg-blue-500/20 p-3 rounded-xl">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                {stats?.roi_count || 0}
              </div>
              <div className="text-sm text-slate-400">
                of {stats?.total_properties || 0} properties
              </div>
            </div>
          </div>
          
          <h3 className="text-xl font-semibold text-white mb-2">Calculate Investment Returns</h3>
          <p className="text-slate-300 text-sm mb-4">
            Estimate ROI and rental yields for all properties using market averages
          </p>
          
          <button
            onClick={calculateROI}
            disabled={processingROI}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {processingROI ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Calculating...
              </>
            ) : (
              'Calculate ROI'
            )}
          </button>
        </div>

        {/* Card 2: Extract Handover Dates */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:border-green-400/50 transition-all">
          <div className="flex items-start justify-between mb-4">
            <div className="bg-green-500/20 p-3 rounded-xl">
              <Calendar className="w-6 h-6 text-green-400" />
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                {stats?.handover_count || 0}
              </div>
              <div className="text-sm text-slate-400">
                of {stats?.total_properties || 0} properties
              </div>
            </div>
          </div>
          
          <h3 className="text-xl font-semibold text-white mb-2">Extract Handover Dates</h3>
          <p className="text-slate-300 text-sm mb-4">
            Parse completion dates from projects and apply to properties
          </p>
          
          <button
            onClick={extractHandoverDates}
            disabled={processingHandover}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {processingHandover ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting...
              </>
            ) : (
              'Extract Dates'
            )}
          </button>
        </div>

        {/* Card 3: Geocode Properties */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:border-purple-400/50 transition-all">
          <div className="flex items-start justify-between mb-4">
            <div className="bg-purple-500/20 p-3 rounded-xl">
              <MapPin className="w-6 h-6 text-purple-400" />
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                {stats?.geocoded_count || 0}
              </div>
              <div className="text-sm text-slate-400">
                {stats?.geocoded_percentage?.toFixed(1) || 0}% geocoded
              </div>
            </div>
          </div>
          
          <h3 className="text-xl font-semibold text-white mb-2">Geocode Properties</h3>
          <p className="text-slate-300 text-sm mb-4">
            Add GPS coordinates for location intelligence (runs in background)
          </p>
          
          <div className="space-y-2">
            <button
              onClick={startGeocoding}
              disabled={processingGeocode || geocodeTask?.status === 'running'}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {processingGeocode ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Starting...
                </>
              ) : geocodeTask?.status === 'running' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running...
                </>
              ) : (
                'Start Geocoding'
              )}
            </button>
            
            {geocodeTask && (
              <button
                onClick={checkGeocodeProgress}
                className="w-full bg-purple-500/30 hover:bg-purple-500/50 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                Check Progress
              </button>
            )}
            
            {geocodeTask?.estimated_time && (
              <div className="text-xs text-slate-400 text-center">
                ETA: {geocodeTask.estimated_time}
              </div>
            )}
          </div>
        </div>

        {/* Card 4: Data Quality Check */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 hover:border-orange-400/50 transition-all">
          <div className="flex items-start justify-between mb-4">
            <div className="bg-orange-500/20 p-3 rounded-xl">
              <CheckCircle className="w-6 h-6 text-orange-400" />
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                {stats?.total_properties || 0}
              </div>
              <div className="text-sm text-slate-400">
                total properties
              </div>
            </div>
          </div>
          
          <h3 className="text-xl font-semibold text-white mb-2">Data Quality Report</h3>
          <p className="text-slate-300 text-sm mb-4">
            Analyze data completeness and identify missing fields
          </p>
          
          <button
            onClick={runQualityCheck}
            disabled={loadingQuality}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loadingQuality ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Run Analysis'
            )}
          </button>
        </div>
      </div>

      {/* Quality Report Modal */}
      {showQualityModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Data Quality Report</h2>
              <button
                onClick={() => setShowQualityModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            {loadingQuality ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              </div>
            ) : qualityReport ? (
              <div className="space-y-4">
                <div className="bg-indigo-500/20 rounded-xl p-4 border border-indigo-500/30">
                  <div className="text-3xl font-bold text-white">
                    {qualityReport.total_properties}
                  </div>
                  <div className="text-slate-300">Total Properties Analyzed</div>
                </div>
                
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-white">Field Completeness</h3>
                  {Object.entries(qualityReport.completeness).map(([field, data]) => (
                    <div key={field} className="bg-slate-700/50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium capitalize">
                          {field.replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-300">
                          {data.count} ({data.percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-600 rounded-full h-2">
                        <div
                          className="bg-indigo-500 h-2 rounded-full transition-all"
                          style={{ width: `${data.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-amber-400 bg-amber-500/10 rounded-lg p-4">
                <AlertCircle className="w-5 h-5" />
                <span>No quality report available</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
