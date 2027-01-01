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
import '@/components/lifeline-glass.css';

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

  const renderItems = (items: typeof NAV_ITEMS, compact: boolean) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = activeRoute === item.id;
      return (
        <button
          key={item.id}
          onClick={() => handleNav(item.id)}
          title={compact ? item.label : undefined}
          aria-label={item.label}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm border transition-all',
            compact && 'justify-center px-0',
            active
              ? 'bg-cyan/[0.12] border-cyan/25 font-semibold text-cyan shadow-[0_8px_24px_-14px_rgb(var(--accent-cyan)/0.65)]'
              : 'border-transparent text-[var(--text-secondary)] hover:bg-cyan/[0.06] hover:text-[var(--text-primary)]',
          )}
        >
          {active && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-cyan"
              style={{ boxShadow: '0 0 10px rgb(var(--accent-cyan) / 0.7)' }}
            />
          )}
          <Icon className={cn('h-[18px] w-[18px] shrink-0 transition-colors', active && 'text-cyan')} />
          {!compact && <span className="truncate">{item.label}</span>}
        </button>
      );
    });

  return (
    <div className="ll-ui relative min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <PortalAtmosphere />

      {/* Desktop Sidebar */}
      <aside className={cn('ll-bar ll-sidebar hidden lg:flex flex-col shrink-0 sticky top-0 z-40 h-screen border-r border-[var(--border-subtle)] transition-[width] duration-200', collapsed ? 'w-[72px]' : 'w-[240px]')}>
        <div className={cn('flex h-16 shrink-0 items-center border-b border-[var(--border-subtle)] px-4', collapsed ? 'justify-center px-0' : 'justify-between')}>
          {!collapsed && (
            <button onClick={() => handleNav('overview')} className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: 'var(--brand-btn-grad)' }}
              >
                <Sparkles className="h-4 w-4" style={{ color: 'var(--brand-btn-fg)' }} />
              </span>
              <span className="font-hero text-sm font-extrabold tracking-[0.14em]">LIFELINE</span>
            </button>
          )}
          <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text-primary)]">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto p-3">
          {groups.map((grp) => (
            <div key={grp} className="space-y-0.5">
              {!collapsed && <div className="px-3 pb-1 text-xs font-medium text-[var(--text-muted)]">{GROUP_LABELS[grp]}</div>}
              {renderItems(NAV_ITEMS.filter((item) => item.group === grp), collapsed)}
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <button onClick={() => handleNav('settings')} aria-label="Profile and settings" className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-cyan/[0.06]', collapsed && 'justify-center')}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan/40 bg-cyan/15 text-xs font-bold text-cyan">{state.preferences.displayName.slice(0, 1).toUpperCase()}</span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{state.preferences.displayName}</span>
                <span className="block truncate text-xs text-[var(--text-muted)]">{state.isDemoData ? 'Demo space' : state.preferences.email}</span>
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.22, ease: 'easeOut' }} className="ll-bar ll-sidebar relative z-10 flex h-full w-72 max-w-[84vw] flex-col border-r border-[var(--border-subtle)] p-3">
              <div className="mb-3 flex items-center justify-between px-3 py-1">
                <span className="font-hero text-sm font-extrabold tracking-[0.14em]">LIFELINE</span>
                <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/[0.06]"><X className="h-4 w-4" /></button>
              </div>
              <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto">{renderItems(NAV_ITEMS, false)}</nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Header Bar */}
        <header className="ll-bar h-16 px-4 md:px-7 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/80 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-4">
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
                    className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] lifeline-card ll-modal p-4 shadow-panel z-50"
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
      <nav className="ll-bar lg:hidden fixed bottom-2 inset-x-3 z-40 h-16 rounded-full bg-[var(--bg-glass)] backdrop-blur-2xl border border-[var(--border-subtle)] shadow-[0_16px_40px_rgba(0,0,0,0.6)] flex items-center justify-around px-2">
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
