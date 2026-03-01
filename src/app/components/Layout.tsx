import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import {
  LayoutDashboard, Droplets, Cloud, Power, Leaf, BarChart3,
  FlaskConical, Bell, Settings, Menu, X, Wifi, WifiOff, Sprout,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useLiveDataContext } from '../context/LiveDataContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/irrigation', label: 'Irrigation', icon: Droplets },
  { to: '/weather', label: 'Weather', icon: Cloud },
  { to: '/pump', label: 'Pump Control', icon: Power },
  { to: '/crops', label: 'Crop Profiles', icon: Leaf },
  { to: '/water', label: 'Water Usage', icon: BarChart3 },
  { to: '/fertigation', label: 'Fertigation', icon: FlaskConical },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

interface LayoutProps {
  isOnline?: boolean;
}

export function Layout() {
  const { settings, themeClasses } = useSettings();
  const { isOnline } = useLiveDataContext();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const currentPage = navItems.find(n => n.end ? location.pathname === '/' : location.pathname.startsWith(n.to)) || navItems[0];

  const padClass = settings.layoutDensity === 'compact' ? 'p-3' : 'p-4 md:p-6';

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-30
          flex flex-col w-64 bg-sidebar border-r border-sidebar-border
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 ${padClass} border-b border-sidebar-border`}>
          <div className={`w-9 h-9 ${themeClasses.primary} rounded-xl flex items-center justify-center flex-shrink-0`}>
            <Sprout className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm text-sidebar-foreground truncate">SISF Monitor</h1>
            <p className="text-xs text-muted-foreground truncate">{settings.deviceName}</p>
          </div>
          <button
            className="ml-auto md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                  isActive
                    ? `${themeClasses.primaryLight} ${themeClasses.primaryText} font-medium`
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{label}</span>
              {label === 'Alerts' && (
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">3</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Status footer */}
        <div className={`${padClass} border-t border-sidebar-border`}>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {isOnline ? (
              <><Wifi className="w-3 h-3 text-green-500" /><span>Device Online</span></>
            ) : (
              <><WifiOff className="w-3 h-3 text-red-500" /><span>Device Offline</span></>
            )}
            <span className="ml-auto">{settings.deviceId}</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className={`flex items-center gap-3 ${padClass} border-b border-border bg-background flex-shrink-0`}>
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <currentPage.icon className={`w-5 h-5 ${themeClasses.primaryText}`} />
            <h2 className="text-foreground">{currentPage.label}</h2>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className={`hidden sm:flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${isOnline ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              {isOnline ? 'Live' : 'Offline'}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className={`flex-1 overflow-y-auto ${padClass}`}>
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 md:hidden bg-background border-t border-border flex items-stretch">
        {navItems.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs transition-colors ${
                isActive ? themeClasses.primaryText : 'text-muted-foreground'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span className="hidden xs:block">{label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}