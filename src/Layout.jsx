import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import RouteTransition from '@/components/core/RouteTransition';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
  Home, 
  Pill, 
  Activity, 
  Calendar, 
  Book, 
  Brain,
  Menu,
  X,
  LogOut,
  User,
  Crown,
  Settings,
  ShoppingBag,
  Gift,
  Users,
  ArrowLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

import { BarChart3 } from 'lucide-react';

const navItems = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'Log Peptide', icon: Pill, page: 'LogPeptide' },
  { name: 'Wellness', icon: Activity, page: 'WellnessCheck' },
  { name: 'Cycle Schedule', icon: Calendar, page: 'Schedule', pro: true },
  { name: 'Library', icon: Book, page: 'PeptideLibrary' },
  { name: 'AI Assessment', icon: Brain, page: 'Assessment', pro: true },
  { name: 'Analytics', icon: BarChart3, page: 'Analytics', pro: true },
  { name: 'Premium', icon: Crown, page: 'Premium', pro: true },
  { name: 'Shop', icon: ShoppingBag, page: 'Shop' },
  { name: 'Community Stacks', icon: Users, page: 'CommunityStacks' },
  { name: 'Refer & Earn', icon: Gift, page: 'Referral' },
  { name: 'Settings', icon: Settings, page: 'Settings' },
];

const bottomTabs = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'Schedule', icon: Calendar, page: 'Schedule' },
  { name: 'Library', icon: Book, page: 'PeptideLibrary' },
  { name: 'Wellness', icon: Activity, page: 'WellnessCheck' },
];

export default function Layout({ children }) {
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const currentPath = location.pathname;

  // Persist last visited sub-route per bottom tab
  useEffect(() => {
    const tab = bottomTabs.find(t => {
      const p = createPageUrl(t.page);
      return currentPath === p || (t.page === 'Home' && currentPath === '/');
    });
    if (tab) {
      sessionStorage.setItem(`tab_last_${tab.page}`, currentPath);
    }
  }, [currentPath]);

  const handleTabClick = useCallback((tab, e) => {
    e.preventDefault();
    const saved = sessionStorage.getItem(`tab_last_${tab.page}`);
    const dest = saved || createPageUrl(tab.page);
    navigate(dest);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-1 bg-slate-900 border-r border-slate-800">
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <img
                src="https://media.base44.com/images/public/69953fda96e0a3dc9b22d9a0/3eada1df1_copilot_image_17726519604811.jpeg"
                alt="PeptidePilot"
                className="w-10 h-10 rounded-xl object-cover"
              />
              <div>
                <h1 className="font-semibold text-white">PeptidePilot</h1>
                <p className="text-xs text-slate-400">Wellness Optimization</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map(item => {
              const isActive = currentPath === createPageUrl(item.page);
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                    isActive
                      ? "bg-violet-600/20 text-violet-300"
                      : item.pro
                      ? "text-teal-400 hover:bg-teal-500/10"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5",
                    isActive ? "text-violet-400" : item.pro ? "text-teal-400" : "text-slate-500"
                  )} />
                  <span className="font-medium">{item.name}</span>
                  {item.pro && !isActive && (
                    <span className="ml-auto bg-teal-500 text-slate-950 px-2 py-0.5 rounded-md text-xs font-semibold shadow-[0_0_8px_rgba(45,212,191,0.35)]">
                      PRO
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Legal links in desktop sidebar */}
          <div className="px-4 pb-2 flex flex-wrap gap-x-3 gap-y-1">
            <Link to={createPageUrl('TermsOfService')} className="text-xs text-slate-600 hover:text-teal-400 transition-colors">Terms</Link>
            <Link to={createPageUrl('PrivacyPolicy')} className="text-xs text-slate-600 hover:text-teal-400 transition-colors">Privacy</Link>
            <Link to={createPageUrl('HealthDisclaimer')} className="text-xs text-slate-600 hover:text-amber-400 transition-colors">Health Disclaimer</Link>
          </div>

          {user && (
            <div className="p-4 border-t border-slate-800">
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
                  <User className="w-5 h-5 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => base44.auth.logout()}
                className="w-full justify-start mt-2 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-slate-900 border-b border-slate-800"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            {currentPath !== '/' && currentPath !== createPageUrl('Home') ? (
              <button onClick={() => window.history.back()} className="p-2 -ml-2 text-slate-400 hover:text-white">
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <img
                src="https://media.base44.com/images/public/69953fda96e0a3dc9b22d9a0/3eada1df1_copilot_image_17726519604811.jpeg"
                alt="PeptidePilot"
                className="w-9 h-9 rounded-lg object-cover"
              />
            )}
            <span className="font-semibold text-white">PeptidePilot</span>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 text-slate-400 hover:text-white"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <div className={cn(
        "lg:hidden fixed top-0 left-0 h-full w-72 z-50 bg-slate-950 border-r border-slate-800 p-6 flex flex-col transition-transform duration-300",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Drawer Header */}
        <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
            <img
              src="https://media.base44.com/images/public/69953fda96e0a3dc9b22d9a0/3eada1df1_copilot_image_17726519604811.jpeg"
              alt="PeptidePilot"
              className="w-9 h-9 rounded-lg object-cover"
            />
          <span className="font-semibold text-white">PeptidePilot</span>
        </div>
          <button onClick={() => setMobileOpen(false)} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1">
          {navItems.map(item => {
            const isActive = currentPath === createPageUrl(item.page);
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                  isActive
                    ? "bg-violet-600/20 text-violet-300"
                    : item.pro
                    ? "text-teal-400 hover:bg-teal-500/10"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5",
                  isActive ? "text-violet-400" : item.pro ? "text-teal-400" : "text-slate-500"
                )} />
                <span className="font-medium">{item.name}</span>
                {item.pro && !isActive && (
                  <span className="ml-auto bg-teal-500 text-slate-950 px-2 py-0.5 rounded-md text-xs font-semibold shadow-[0_0_8px_rgba(45,212,191,0.35)]">
                    PRO
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        {user && (
          <div className="border-t border-slate-800 pt-4 mt-4">
            <div className="flex items-center gap-3 px-2 py-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-slate-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              onClick={() => base44.auth.logout()}
              className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Tab Bar — mobile only */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-900 border-t border-slate-800 flex"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {bottomTabs.map(tab => {
          const tabPath = createPageUrl(tab.page);
          const isActive = currentPath === tabPath || (tab.page === 'Home' && currentPath === '/');
          return (
            <a
              key={tab.page}
              href={tabPath}
              onClick={(e) => handleTabClick(tab, e)}
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 min-h-[56px] transition-colors ${
                isActive ? 'text-violet-400' : 'text-slate-500'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{tab.name}</span>
            </a>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="lg:pl-72 pt-16 lg:pt-0 pb-20 lg:pb-0 overflow-hidden">
        <RouteTransition>
          {children}
        </RouteTransition>
      </main>
    </div>
  );
}