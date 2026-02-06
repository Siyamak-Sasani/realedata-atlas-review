import { NavLink } from 'react-router-dom';

const navigation = [
  { name: 'Developers', href: '/developers', icon: '🏢' },
  { name: 'Brokers', href: '/admin/brokers', icon: '👔' },
  { name: 'Outreach', href: '/outreach', icon: '📧' },
  { name: 'Data Enrichment', href: '/data-enrichment', icon: '🔬' },
  { name: 'Market Intel', href: '/market-intelligence', icon: '📈' },
  { name: 'Sold Properties', href: '/sold-properties', icon: '💰' },
  { name: 'Realtors', href: '/realtors', icon: '👥' },
  { name: 'Analytics', href: '/analytics', icon: '📊' },
  { name: 'Analytics API', href: '/analytics-api', icon: '🔌' },
  { name: 'Settings', href: '/settings', icon: '⚙️' },
];

interface SidebarProps {
  mobileMenuOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileMenuOpen, onCloseMobile }: SidebarProps) {
  return (
    <div className={`
      fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col
      transform transition-transform duration-300 ease-in-out
      lg:translate-x-0
      ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}>
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-gold-500 rounded-lg flex items-center justify-center text-white font-bold">
            UAE
          </div>
          <div>
            <div className="font-bold text-gray-900">Property Hub</div>
            <div className="text-xs text-gray-500">Super Dash</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`
            }
          >
            <span className="text-xl">{item.icon}</span>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <div className="text-xs text-gray-500">Last sync: 2 mins ago</div>
        <div className="flex items-center gap-2 mt-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-xs text-gray-600">All systems operational</span>
        </div>
      </div>
    </div>
  );
}
