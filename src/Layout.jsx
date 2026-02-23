import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import {
  Home,
  Pill,
  Activity,
  Calendar,
  Target,
  Book,
  Brain,
  Menu,
  X,
  LogOut,
  User,
  Crown,
  Settings,
  BarChart3,
  Watch
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const navItems = [
  { name: 'Home',          icon: Home,     page: 'Home' },
  { name: 'Log Peptide',   icon: Pill,     page: 'LogPeptide' },
  { name: 'Wellness',      icon: Activity, page: 'WellnessCheck' },
  { name: 'Cycle Schedule',icon: Calendar, page: 'Schedule' },
  { name: 'Goals',         icon: Target,   page: 'Goals' },
  { name: 'Library',       icon: Book,     page: 'PeptideLibrary' },
  { name: 'AI Assessment', icon: Brain,    page: 'Assessment',    pro: true },
  { name: 'Analytics',     icon: BarChart3,page: 'Analytics',     pro: true },
  { name: 'Integrations',  icon: Watch,    page: 'Integrations',  pro: true },
  { name: 'Premium',       icon: Crown,    page: 'Premium',       highlight: true },
  { name: 'Settings',      icon: Settings, page: 'Settings' },
];

export default function Layout({ children }) {
  const [user, setUser]           = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location                  = useLocation();
  const currentPath               = location.pathname;

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen" style={{ background: '#0B0F19', color: '#FFFFFF', fontFamily: "'Inter', sans-serif" }}>

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-72 lg:flex-col" style={{ zIndex: 40 }}>
        <div className="flex flex-col flex-1 overflow-y-auto" style={{ background: '#121722', borderRight: '1px solid #1E2430' }}>

          {/* Logo */}
          <div className="p-6" style={{ borderBottom: '1px solid #1E2430' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)' }}>
                <Pill className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-white text-base">PeptideTrack</h1>
                <p className="text-xs" style={{ color: '#A7B0C0' }}>Wellness Optimization</p>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-3 space-y-0.5">
            {navItems.map(item => {
              const isActive = currentPath === createPageUrl(item.page);
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={cn(
                    'flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group',
                    isActive
                      ? 'nav-active font-medium'
                      : item.highlight
                        ? 'text-amber-400 hover:bg-amber-500/10'
                        : 'hover:bg-white/5'
                  )}
                  style={{
                    color: isActive ? '#00C2A8' : item.highlight ? '#F5C16C' : '#A7B0C0',
                    background: isActive ? 'rgba(0,194,168,0.1)' : undefined,
                  }}
                >
                  <item.icon className="w-4.5 h-4.5 shrink-0" style={{ width: 18, height: 18 }} />
                  <span className="text-sm font-medium">{item.name}</span>
                  {item.pro && (
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{ background: 'rgba(0,194,168,0.15)', color: '#00C2A8' }}>
                      PRO
                    </span>
                  )}
                  {item.highlight && (
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{ background: 'rgba(245,193,108,0.15)', color: '#F5C16C' }}>
                      ★
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User */}
          {user && (
            <div className="p-4" style={{ borderTop: '1px solid #1E2430' }}>
              <div className="flex items-center gap-3 px-3 py-2 rounded-xl" style={{ background: '#0B0F19' }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: '#1E2430' }}>
                  <User className="w-4 h-4" style={{ color: '#A7B0C0' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                  <p className="text-xs truncate" style={{ color: '#A7B0C0' }}>{user.email}</p>
                </div>
              </div>
              <button
                onClick={() => base44.auth.logout()}
                className="w-full mt-2 flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors hover:bg-white/5"
                style={{ color: '#A7B0C0' }}
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── Mobile Header ── */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50"
        style={{ background: '#121722', borderBottom: '1px solid #1E2430' }}>
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00C2A8, #4DE2C1)' }}>
              <Pill className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm">PeptideTrack</span>
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg transition-colors"
            style={{ color: '#A7B0C0' }}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav className="p-3 space-y-0.5 max-h-[80vh] overflow-y-auto"
            style={{ background: '#121722', borderTop: '1px solid #1E2430' }}>
            {navItems.map(item => {
              const isActive = currentPath === createPageUrl(item.page);
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all"
                  style={{
                    color: isActive ? '#00C2A8' : '#A7B0C0',
                    background: isActive ? 'rgba(0,194,168,0.1)' : undefined,
                  }}
                >
                  <item.icon style={{ width: 18, height: 18 }} />
                  <span className="text-sm font-medium">{item.name}</span>
                  {(item.pro || item.highlight) && (
                    <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{ background: 'rgba(0,194,168,0.15)', color: '#00C2A8' }}>
                      {item.highlight ? '★' : 'PRO'}
                    </span>
                  )}
                </Link>
              );
            })}
            {user && (
              <button
                onClick={() => base44.auth.logout()}
                className="w-full mt-3 flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all"
                style={{ color: '#A7B0C0' }}
              >
                <LogOut style={{ width: 18, height: 18 }} />
                <span className="text-sm font-medium">Sign out</span>
              </button>
            )}
          </nav>
        )}
      </header>

      {/* ── Main Content ── */}
      <main className="lg:pl-72 pt-14 lg:pt-0 min-h-screen" style={{ background: '#0B0F19' }}>
        {children}
      </main>
    </div>
  );
}