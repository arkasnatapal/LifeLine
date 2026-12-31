import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
import { PortalAtmosphere } from '@/components/LifelinePrimitives';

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

const GROUP_LABELS: Record<'core' | 'life' | 'mind', string> = {
  core: 'Daily Pulse',
  life: 'Life Spaces',
  mind: 'Mind & Insights',
};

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

  const groups: Array<'core' | 'life' | 'mind'> = ['core', 'life', 'mind'];

  return (
    <div className="relative min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <PortalAtmosphere />

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'relative z-20 hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 backdrop-blur-2xl transition-all duration-300 sticky top-0 h-screen',
          collapsed ? 'w-[80px]' : 'w-[258px]'
        )}
      >
        {/* Brand */}
        <div className="h-[72px] px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <button
            onClick={() => handleNav('overview')}
            className="flex items-center gap-3 overflow-hidden group"
          >
            <div className="relative h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-cyan/25 via-violet/20 to-transparent border border-cyan/40 flex items-center justify-center shadow-glow-cyan group-hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4 text-cyan" />
            </div>
            {!collapsed && (
              <div className="text-left leading-tight">
                <div className="font-hero font-extrabold tracking-[0.18em] text-sm">LIFELINE</div>
                <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
                  Life OS
                </div>
              </div>
            )}
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((grp) => (
            <div key={grp} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {GROUP_LABELS[grp]}
                </div>
              )}
              {NAV_ITEMS.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm transition-all relative',
                      active
                        ? 'text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan/15 via-violet/10 to-transparent border border-cyan/30 shadow-[0_0_24px_rgba(0,240,255,0.12)]"
                      />
                    )}
                    <Icon className={cn('relative z-10 w-[18px] h-[18px] shrink-0', active && 'text-cyan')} />
                    {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-[var(--border-subtle)]">
          <button
            onClick={() => handleNav('settings')}
            className="w-full flex items-center gap-3 p-2 rounded-full hover:bg-white/[0.05] border border-transparent hover:border-[var(--border-subtle)] transition-all"
          >
            <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-cyan/35 to-violet/45 border border-white/25 flex items-center justify-center text-xs font-hero font-bold">
              {state.preferences.displayName.slice(0, 1).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="text-left overflow-hidden flex-1 pr-2">
                <div className="text-sm font-semibold truncate">{state.preferences.displayName}</div>
                <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {state.isDemoData ? 'Demo space' : state.preferences.email}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative w-72 max-w-[84vw] bg-[var(--bg-secondary)]/95 backdrop-blur-2xl border-r border-[var(--border-subtle)] h-full flex flex-col p-4 z-10"
            >
              <div className="flex items-center justify-between mb-6 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-cyan/30 to-violet/30 border border-cyan/40 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-cyan" />
                  </div>
                  <span className="font-hero font-extrabold tracking-[0.16em] text-sm">LIFELINE</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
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
                        'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm transition-colors',
                        active
                          ? 'bg-cyan/12 text-cyan font-semibold border border-cyan/25'
                          : 'text-[var(--text-secondary)] hover:bg-white/[0.05]'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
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
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber/15 text-amber border border-amber/30">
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
              className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-cyan" />
              <span>Search or jump…</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.07] text-[var(--text-muted)]">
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
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.04] hover:bg-white/[0.09] transition-colors relative"
              >
                <Bell className="w-4 h-4 text-[var(--text-secondary)]" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00F0FF]" />
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 lifeline-card p-4 shadow-panel z-50"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan">
                        Updates
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <div className="p-3 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)]">
                        <div className="font-semibold mb-0.5">Voice output is OFF by default</div>
                        <div className="text-[var(--text-muted)] leading-relaxed">
                          LIFELINE works fully text-first. Enable optional speech anytime in Settings → Voice &amp; Audio.
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)]">
                        <div className="font-semibold mb-0.5">Evening check-in reminder</div>
                        <div className="text-[var(--text-muted)] leading-relaxed">
                          A short reflection after your gym block helps connect energy and recovery trends.
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quick Add */}
            <button
              onClick={() => setQuickCaptureOpen(true)}
              className="lifeline-btn-primary py-2 px-3 md:px-4 text-xs md:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Quick Capture</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 md:px-7 py-5 md:py-7 pb-24 lg:pb-10 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Dock */}
      <nav className="lg:hidden fixed bottom-2 inset-x-3 z-40 h-16 rounded-full bg-[var(--bg-glass)] backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_16px_40px_rgba(0,0,0,0.6)] flex items-center justify-around px-2">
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
                'flex flex-col items-center justify-center gap-0.5 px-3.5 py-1.5 rounded-full text-[10px] transition-all',
                active ? 'text-cyan font-semibold bg-cyan/10' : 'text-[var(--text-muted)]'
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
