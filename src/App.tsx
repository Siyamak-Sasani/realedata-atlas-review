import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, lazy, Suspense } from 'react';
import { DashboardPage } from './pages/DashboardPage';
import { AddDeveloperPage } from './pages/AddDeveloperPage';
import { DevelopersPage } from './pages/DevelopersPage';
import NotificationsPanel from './components/NotificationsPanel';
import toast, { Toaster } from 'react-hot-toast';

// Lazy load heavy pages for better performance
const BusinessOverview = lazy(() => import('./pages/BusinessOverview'));
const Chat = lazy(() => import('./pages/Chat'));
const DeveloperDetailPage = lazy(() => import('./pages/DeveloperDetail'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const BuildingsList = lazy(() => import('./pages/BuildingsList'));
const BuildingDetail = lazy(() => import('./pages/BuildingDetail'));
const PropertyDetail = lazy(() => import('./pages/PropertyDetail'));
const UnassignedProperties = lazy(() => import('./pages/UnassignedProperties'));
const FlexibleUpload = lazy(() => import('./pages/FlexibleUpload'));
const FileCategorizer = lazy(() => import('./pages/FileCategorizer'));
const DeveloperAnalytics = lazy(() => import('./pages/DeveloperAnalytics'));
const DeveloperOutreachPage = lazy(() => import('./pages/DeveloperOutreachPage'));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage').then(m => ({ default: m.SubscriptionPage })));
const BrokerManagement = lazy(() => import('./pages/BrokerManagement'));
const DataEnrichment = lazy(() => import('./pages/DataEnrichment'));
const SmartBulkUpload = lazy(() => import('./components/SmartBulkUpload'));
const LightningUpload = lazy(() => import('./pages/LightningUpload'));
const Listings = lazy(() => import('./pages/Listings'));
const BetaApplications = lazy(() => import('./pages/BetaApplications'));
const SalesResources = lazy(() => import('./pages/SalesResources'));
const AtlasMatcher = lazy(() => import('./pages/AtlasMatcher'));
const AtlasPlus = lazy(() => import('./pages/AtlasPlus'));
const DLDMarketIntelligence = lazy(() => import('./pages/DLDMarketIntelligence'));
const SoldPropertiesDashboard = lazy(() => import('./pages/SoldPropertiesDashboard'));
const MarketIntelligence = lazy(() => import('./pages/MarketIntelligence'));
const AnalyticsAPI = lazy(() => import('./pages/AnalyticsAPI'));

// Real auth context using backend JWT
function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('token');
  });

  const login = async (password: string) => {
    try {
      const response = await fetch('/api/v1/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Login failed:', error);
        toast.error('Login failed: ' + (error.detail || 'Invalid credentials'));
        return false;
      }

      const data = await response.json();
      console.log('Login successful:', data.message);
      
      // Store JWT token in localStorage
      localStorage.setItem('token', data.token);
      setIsAuthenticated(true);
      return true;
      
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Login failed. Please try again.');
      return false;
    }
  };

  const logout = async () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };

  return { isAuthenticated, login, logout };
}

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

// Loading Fallback Component
function PageLoadingFallback() {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

// Sidebar Component with Mobile Support
function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [toolsOpen, setToolsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNavClick = () => {
    // Close sidebar on mobile when nav item is clicked
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  // Get user ID from token for WebSocket connection
  const getUserId = () => {
    const token = localStorage.getItem('token');
    if (!token) return '';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.sub || '';
    } catch {
      return '';
    }
  };

  // Main visible navigation items
  const mainNavItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/dld-market-intelligence', label: 'DLD Market Intelligence', icon: '🏛️' },
    { path: '/chat', label: 'Atlas Assistant', icon: '🗺️' },
    { path: '/atlas-matcher', label: 'Atlas Matcher', icon: '🎯' },
    { path: '/atlas-plus', label: 'Atlas+ (in development)', icon: '💬', badge: 'DEV' },
    { path: '/developers', label: 'Developers', icon: '🏢' },
  ];

  // Tools submenu items
  const toolsItems = [
    { path: '/outreach', label: 'Outreach', icon: '📧' },
    { path: '/realtors', label: 'Realtors', icon: '👥' },
    { path: '/beta-applications', label: 'Beta Applications', icon: '🔥' },
    { path: '/sales-resources', label: 'Sales Resources', icon: '💬' },
    { path: '/listings', label: 'Listings', icon: '🏠' },
    { path: '/analytics', label: 'Analytics', icon: '📈' },
    { path: '/subscription', label: 'Subscription', icon: '💳' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
    { path: '/business-overview', label: 'Business Overview', icon: '💼' },
    { path: '/smart-bulk-upload', label: 'Smart Bulk Upload', icon: '⚡' },
    { path: '/lightning-upload', label: 'Lightning Upload', icon: '⚡' },
    { path: '/data-enrichment', label: 'Data Enrichment', icon: '🔬' },
  ];

  // Check if any tools item is active
  const isToolsActive = toolsItems.some(item => location.pathname === item.path);

  // Auto-open TOOLS menu if a tools page is active
  useEffect(() => {
    if (isToolsActive) {
      setToolsOpen(true);
    }
  }, [isToolsActive]);

  return (
    <>
      {/* Mobile Backdrop/Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          w-64 bg-gradient-to-b from-blue-900 to-blue-800 text-white flex flex-col h-screen fixed left-0 top-0 z-50
          transition-transform duration-300 ease-in-out
          lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo/Brand */}
        <div className="p-6 border-b border-blue-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-bold text-blue-900">
              UAE
            </div>
            <div>
              <div className="font-bold text-lg">Property Hub</div>
              <div className="text-xs text-blue-300">Admin Dashboard</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {/* Main Navigation Items */}
          {mainNavItems.map((item: any) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={handleNavClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-white bg-opacity-10 text-white font-medium'
                    : 'text-blue-100 hover:bg-white hover:bg-opacity-5'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 text-xs font-semibold bg-yellow-500 text-yellow-900 rounded">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {/* TOOLS Dropdown Menu */}
          <div className="space-y-1">
            <button
              onClick={() => setToolsOpen(!toolsOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all min-h-[44px] ${
                isToolsActive
                  ? 'bg-white bg-opacity-10 text-white font-medium'
                  : 'text-blue-100 hover:bg-white hover:bg-opacity-5'
              }`}
            >
              <span className="text-xl">🛠️</span>
              <span className="flex-1 text-left">TOOLS</span>
              <span className="text-sm transform transition-transform" style={{ transform: toolsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                ▼
              </span>
            </button>

            {/* Tools Submenu */}
            {toolsOpen && (
              <div className="ml-4 space-y-1 mt-1">
                {toolsItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={handleNavClick}
                      className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-all min-h-[40px] text-sm ${
                        isActive
                          ? 'bg-white bg-opacity-10 text-white font-medium'
                          : 'text-blue-100 hover:bg-white hover:bg-opacity-5'
                      }`}
                    >
                      <span className="text-lg">{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-blue-700">
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center font-bold text-blue-900 text-sm">
              A
            </div>
            <div className="flex-1">
              <div className="font-medium text-sm">Admin</div>
              <div className="text-xs text-blue-300">Administrator</div>
            </div>
            {/* Notifications Bell - Desktop */}
            <div className="hidden lg:block">
              <NotificationsPanel userId={getUserId()} />
            </div>
          </div>
          <button
            onClick={() => {
              // Open broker dashboard in new tab
              // For local development: uses current host
              // For production: uses root path (same domain)
              const brokerUrl = window.location.origin + '/';
              window.open(brokerUrl, '_blank');
            }}
            className="w-full px-4 py-2 mb-2 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 rounded-lg transition-all text-sm font-medium text-blue-900 flex items-center justify-center gap-2 min-h-[44px]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <span>Switch to Broker Dash</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors text-sm font-medium min-h-[44px]"
          >
            Logout
          </button>
        </div>
      </div>
    </>
  );
}

// Mobile Top Bar with Hamburger Menu
function MobileTopBar({ onMenuClick }: { onMenuClick: () => void }) {
  // Get user ID from token for WebSocket connection
  const getUserId = () => {
    const token = localStorage.getItem('token');
    if (!token) return '';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.sub || '';
    } catch {
      return '';
    }
  };
  
  return (
    <div className="lg:hidden fixed top-0 left-0 right-0 bg-gradient-to-r from-blue-900 to-blue-800 text-white z-30 px-4 py-3 flex items-center gap-3 justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center font-bold text-blue-900 text-sm">
            UAE
          </div>
          <div className="font-bold">Property Hub</div>
        </div>
      </div>
      
      {/* Notifications Panel */}
      <div className="text-white">
        <NotificationsPanel userId={getUserId()} />
      </div>
    </div>
  );
}

// Layout with Sidebar
function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <MobileTopBar onMenuClick={() => setSidebarOpen(true)} />
      
      {/* Main Content Area */}
      <div className="lg:ml-64 flex-1 pt-14 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}

// Login Page
function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await login(password);
    if (success) {
      navigate('/');
    } else {
      setError('Invalid password. Check the hint below.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl items-center justify-center text-blue-900 font-bold text-2xl mb-4">
            UAE
          </div>
          <h2 className="text-3xl font-bold text-gray-900">Admin Login</h2>
          <p className="text-gray-600 mt-2">UAE Property Hub Dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Enter admin password"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}

// NOTE: DevelopersPage has been moved to pages/DevelopersPage.tsx and is imported at the top of this file

// Placeholder pages for other routes
function RealtorsPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Realtors</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-600">Realtors page coming soon...</p>
      </div>
    </div>
  );
}


function AnalyticsPage() {
  return <DeveloperAnalytics />;
}

function SettingsPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Settings</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-600">Settings page coming soon...</p>
      </div>
    </div>
  );
}

export default function App() {
  console.log('App component rendering');
  
  return (
    <BrowserRouter basename="/admin">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <DashboardPage />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/business-overview"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <BusinessOverview />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/smart-bulk-upload"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <SmartBulkUpload />
                  </Suspense>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/lightning-upload"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <LightningUpload />
                  </Suspense>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/dld-market-intelligence"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <DLDMarketIntelligence />
                  </Suspense>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Chat />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/atlas-matcher"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <AtlasMatcher />
                  </Suspense>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/atlas-plus"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Suspense fallback={<PageLoadingFallback />}>
                    <AtlasPlus />
                  </Suspense>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

        <Route
          path="/developers"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <DevelopersPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/add"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <AddDeveloperPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:id"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <DeveloperDetailPage />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:id/unassigned"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <UnassignedProperties />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:id/upload"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <FlexibleUpload />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:developerId/projects/:projectId"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <ProjectDetail />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:developerId/projects/:projectId/buildings"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <BuildingsList />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/developers/:developerId/projects/:projectId/buildings/:buildingId"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <BuildingDetail />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/properties/:propertyId"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<div className="p-6">Loading...</div>}>
                  <PropertyDetail />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/brokers"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <BrokerManagement />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/realtors"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <RealtorsPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/listings"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <Listings />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/listings/:id"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <PropertyDetail />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <AnalyticsPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/categorizer"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <FileCategorizer />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/data-enrichment"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <DataEnrichment />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/sold-properties"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <SoldPropertiesDashboard />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/market-intelligence"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <MarketIntelligence />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics-api"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <AnalyticsAPI />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/outreach"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <DeveloperOutreachPage />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <SettingsPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subscription"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <SubscriptionPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/beta-applications"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <BetaApplications />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/sales-resources"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<PageLoadingFallback />}>
                  <SalesResources />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      {/* Toast Notifications Container */}
      <Toaster position="top-right" />
  </BrowserRouter>
  );
}
