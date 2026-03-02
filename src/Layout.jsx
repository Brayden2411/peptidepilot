import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

import { BarChart3, Watch } from 'lucide-react';

const navItems = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'Log Peptide', icon: Pill, page: 'LogPeptide' },
  { name: 'Wellness', icon: Activity, page: 'WellnessCheck' },
  { name: 'Cycle Schedule', icon: Calendar, page: 'Schedule' },

  { name: 'Library', icon: Book, page: 'PeptideLibrary' },
  { name: 'AI Assessment', icon: Brain, page: 'Assessment' },
  { name: 'Analytics', icon: BarChart3, page: 'Analytics', highlight: true },
  { name: 'Integrations', icon: Watch, page: 'Integrations', highlight: true },
  { name: 'Premium', icon: Crown, page: 'Premium', highlight: true },
  { name: 'Settings', icon: Settings, page: 'Settings' }
];

export default function Layout({ children }) {
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const currentPath = location.pathname;

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-1 bg-slate-900 border-r border-slate-800">
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Pill className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-semibold text-white">PeptideTrack</h1>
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
                      : "text-slate-400 hover:bg-slate-800 hover:text-white",
                    item.highlight && !isActive && "bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5",
                    isActive ? "text-violet-400" : item.highlight ? "text-amber-400" : "text-slate-500"
                  )} />
                  <span className="font-medium">{item.name}</span>
                  {item.highlight && (
                    <span className="ml-auto text-xs bg-gradient-to-r from-amber-500 to-orange-500 text-white px-2 py-0.5 rounded-full">
                      PRO
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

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
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Pill className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white">PeptideTrack</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 text-slate-400"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <nav className="bg-slate-900 border-t border-slate-800 p-4 space-y-1">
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
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5",
                    isActive ? "text-violet-400" : "text-slate-500"
                  )} />
                  <span className="font-medium">{item.name}</span>
                </Link>
              );
            })}
            {user && (
              <Button
                variant="ghost"
                onClick={() => base44.auth.logout()}
                className="w-full justify-start mt-4 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
            )}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="lg:pl-72 pt-16 lg:pt-0">
        {children}
      </main>
    </div>
  );
}