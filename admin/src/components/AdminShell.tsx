'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Wrench,
  FolderKanban,
  CalendarCheck2,
  Star,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  Search,
  Bell,
  ChevronDown,
} from 'lucide-react';
import { apiRequest, clearAuth, DashboardData, getStoredUser, getToken, User } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/providers', label: 'Service Providers', icon: Briefcase },
  { href: '/services', label: 'Services', icon: Wrench },
  { href: '/categories', label: 'Categories', icon: FolderKanban },
  { href: '/bookings', label: 'Bookings', icon: CalendarCheck2 },
  { href: '/reviews', label: 'Reviews', icon: Star },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser();
    if (!token || !stored || stored.role !== 'ADMIN') {
      router.replace('/login');
      return;
    }
    setUser(stored);
    setReady(true);

    apiRequest<DashboardData>('/admin/dashboard')
      .then((res) => setPendingCount(res.summary.pending_bookings))
      .catch(() => {});
  }, [router]);

  function handleLogout() {
    clearAuth();
    router.replace('/login');
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchText.trim()) return;
    const q = searchText.trim().toLowerCase();
    if (q.includes('provider')) router.push('/providers');
    else if (q.includes('user') || q.includes('customer')) router.push('/users');
    else if (q.includes('service')) router.push('/services');
    else if (q.includes('categor')) router.push('/categories');
    else if (q.includes('review')) router.push('/reviews');
    else router.push('/bookings');
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy/15" />
          <div className="h-3 w-32 rounded bg-navy/10" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-navy text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">HomeEase</span>
              <span className="block text-[10px] uppercase tracking-widest text-teal-soft/80">
                Admin Console
              </span>
            </div>
          </Link>
          <button
            className="lg:hidden text-white/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-teal text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden p-2 rounded-lg text-navy hover:bg-slate-100"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-lg sm:text-xl font-bold text-navy leading-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 hidden md:block truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden sm:flex items-center bg-surface border border-slate-200 rounded-xl px-3 py-1.5 w-56 lg:w-64"
            >
              <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Jump to bookings, providers..."
                className="bg-transparent text-xs text-navy w-full focus:outline-none"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 text-navy hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal text-white text-[10px] font-bold flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-lg border border-slate-100 p-4 z-30">
                  <p className="text-xs font-bold text-navy mb-2">
                    Operations Alerts
                  </p>
                  <Link
                    href="/bookings"
                    onClick={() => setNotifOpen(false)}
                    className="block p-2.5 rounded-xl bg-surface hover:bg-teal-soft/50 text-xs text-navy"
                  >
                    <span className="font-semibold">{pendingCount}</span>{' '}
                    pending booking(s) awaiting provider assignment.
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                <div className="w-7 h-7 rounded-lg bg-navy text-white text-xs font-bold flex items-center justify-center">
                  {user?.name?.charAt(0).toUpperCase() || 'A'}
                </div>
                <span className="hidden md:block text-xs font-semibold text-navy">
                  {user?.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-lg border border-slate-100 p-2 z-30">
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-navy hover:bg-slate-50"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
