import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  Sparkles,
  Target,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type { NavRoute } from '@/types/lifeline';
import { useLifeline } from '@/store/LifelineContext';
import { cn } from '@/lib/utils';

export const NAV_ITEMS: Array<{
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'life' | 'mind';
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'core' },
  { id: 'my-day', label: 'My Day', icon: Activity, group: 'core' },
  { id: 'timeline', label: 'Timeline', icon: CalendarClock, group: 'core' },
  { id: 'academics', label: 'Academics', icon: GraduationCap, group: 'life' },
  { id: 'fitness', label: 'Fitness', icon: Dumbbell, group: 'life' },
  { id: 'nutrition', label: 'Nutrition', icon: Utensils, group: 'life' },
  { id: 'health', label: 'Health', icon: HeartPulse, group: 'life' },
  { id: 'journal', label: 'Journal', icon: BookOpen, group: 'mind' },
  { id: 'relationships', label: 'Relationships', icon: Users, group: 'mind' },
  { id: 'goals', label: 'Goals', icon: Target, group: 'mind' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'mind' },
  { id: 'companion', label: 'AI Companion', icon: MessageSquareText, group: 'mind' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'mind' },
];

const ROUTE_TITLES: Record<NavRoute, { title: string; subtitle: string }> = {
  overview: { title: 'Life Overview', subtitle: 'Your connected daily command centre' },
  'my-day': { title: 'My Day', subtitle: 'Effortless activity tracking across every domain' },
  timeline: { title: 'Timeline', subtitle: 'Planned, ongoing, and completed blocks in sequence' },
  academics: { title: 'Academics', subtitle: 'Subjects, topics, focus sessions, and revision' },
  fitness: { title: 'Fitness', subtitle: 'Training volume, progressive overload, and recovery' },
  nutrition: { title: 'Nutrition', subtitle: 'Meals, macros, hydration, and estimate transparency' },
  health: { title: 'Health & Wellness', subtitle: 'Sleep quality, mood, energy, and gentle check-ins' },
  journal: { title: 'Personal Journal', subtitle: 'Private, calm, distraction-free reflection' },
  relationships: { title: 'Relationships', subtitle: 'Important people, moments, and private notes' },
  goals: { title: 'Goals & Planning', subtitle: 'Long-term direction translated into manageable steps' },
  analytics: { title: 'Life Analytics', subtitle: 'Deterministic cross-domain trends with honest gaps' },
  companion: { title: 'LIFELINE AI', subtitle: 'Contextual companion with transparent memory' },
  settings: { title: 'Settings', subtitle: 'Personalization, voice preferences, privacy & data' },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    activeRoute,
    setActiveRoute,
    setCommandOpen,
    setQuickCaptureOpen,
  } = useLifeline();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  const meta = ROUTE_TITLES[activeRoute];
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  const handleNav = (id: NavRoute) => {
    setActiveRoute(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 backdrop-blur-xl transition-all duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[76px]' : 'w-[248px]'
        )}
      >
        {/* Brand */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <button
            onClick={() => handleNav('overview')}
            className="flex items-center gap-3 overflow-hidden"
          >
            <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-cyan/25 to-violet/25 border border-cyan/30 flex items-center justify-center shadow-glow-cyan">
              <Sparkles className="w-4 h-4 text-cyan" />
            </div>
            {!collapsed && (
              <div className="text-left leading-tight">
                <div className="font-display font-bold tracking-[0.14em] text-sm">LIFELINE</div>
                <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase">
                  Personal OS
                </div>
              </div>
            )}
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/5 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all relative',
                  active
                    ? 'bg-cyan/10 text-cyan font-medium border border-cyan/20'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04] border border-transparent'
                )}
              >
                <Icon className={cn('w-[18px] h-[18px] shrink-0', active && 'text-cyan')} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-[var(--border-subtle)]">
          <button
            onClick={() => handleNav('settings')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.04] transition-colors"
          >
            <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-violet/40 to-cyan/40 border border-white/15 flex items-center justify-center text-xs font-semibold">
              {state.preferences.displayName.slice(0, 1).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="text-left overflow-hidden flex-1">
                <div className="text-sm font-medium truncate">{state.preferences.displayName}</div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  {state.isDemoData ? 'Demo workspace' : state.preferences.email}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[82vw] bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)] h-full flex flex-col p-4 z-10">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-cyan" />
                <span className="font-display font-bold tracking-[0.14em] text-sm">LIFELINE</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm',
                      active
                        ? 'bg-cyan/10 text-cyan font-medium border border-cyan/20'
                        : 'text-[var(--text-secondary)] hover:bg-white/[0.04]'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Bar */}
        <header className="h-16 px-4 md:px-7 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/80 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-white/5"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="font-display font-semibold text-base md:text-lg truncate">
                  {meta.title}
                </h1>
                {state.isDemoData && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber/10 text-amber border border-amber/20">
                    Demo data
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-xs text-[var(--text-muted)] truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            {/* Search / Ctrl+K */}
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.035] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:border-white/20 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search or jump…</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[var(--text-muted)]">
                Ctrl K
              </kbd>
            </button>

            <div className="hidden xl:flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)] px-2.5">
              <span>{dateStr}</span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-primary)]">{timeStr}</span>
            </div>

            {/* Quick Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] hover:bg-white/[0.07] transition-colors relative"
              >
                <Bell className="w-4 h-4 text-[var(--text-secondary)]" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-cyan" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 lifeline-card p-4 shadow-panel z-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      Updates
                    </span>
                    <button onClick={() => setNotifOpen(false)} className="text-xs text-cyan">
                      Close
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
                      <div className="font-medium mb-0.5">Voice output is OFF by default</div>
                      <div className="text-[var(--text-muted)]">
                        LIFELINE works fully text-first. Enable optional speech anytime in Settings → Voice &amp; Audio.
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
                      <div className="font-medium mb-0.5">Evening check-in reminder</div>
                      <div className="text-[var(--text-muted)]">
                        A short reflection after your gym block helps connect energy and recovery trends.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Add */}
            <button
              onClick={() => setQuickCaptureOpen(true)}
              className="lifeline-btn-primary py-2 px-3 md:px-3.5 text-xs md:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Quick Capture</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 md:px-7 py-5 md:py-6 pb-24 lg:pb-8 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[var(--bg-secondary)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] flex items-center justify-around px-2">
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'my-day', label: 'My Day', icon: Activity },
            { id: 'companion', label: 'AI', icon: MessageSquareText },
            { id: 'analytics', label: 'Insights', icon: BarChart3 },
            { id: 'settings', label: 'More', icon: Settings },
          ] as Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[10px] transition-colors',
                active ? 'text-cyan font-medium' : 'text-[var(--text-muted)]'
              )}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
