import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Brain,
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
  Target,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type { NavRoute } from '@/types/lifeline';
import { useLifeline } from '@/store/LifelineContext';
import { cn } from '@/lib/utils';
import { formatInTimezone, getLocale, getTranslations } from '@/lib/i18n';
import { PortalAtmosphere } from '@/components/LifelinePrimitives';
import { LifelineLogo } from '@/components/LifelineLogo';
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
  { id: 'intelligence', label: 'Intelligence', icon: Brain, group: 'mind' },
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
  intelligence: { title: 'Intelligence Engine', subtitle: 'On-device learning, IndexedDB memory & capability status' },
  companion: { title: 'LIFELINE AI', subtitle: 'Contextual companion with transparent memory' },
  settings: { title: 'Settings', subtitle: 'Personalization, voice preferences, privacy & data' },
};

const INITIAL_NOTIFICATIONS: Array<{
  id: string;
  title: string;
  body: string;
  actionLabel: string;
  route: NavRoute;
}> = [
  {
    id: 'voice-default',
    title: 'Voice output is OFF by default',
    body: 'LIFELINE works fully text-first. Enable optional speech anytime in Settings → Voice & Audio.',
    actionLabel: 'Open Settings →',
    route: 'settings',
  },
  {
    id: 'evening-checkin',
    title: 'Evening check-in reminder',
    body: 'A short reflection after your gym block helps connect energy and recovery trends.',
    actionLabel: 'Open Journal →',
    route: 'journal',
  },
];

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
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [now, setNow] = useState(new Date());
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [state.preferences.avatarUrl]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      } else if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  const meta = ROUTE_TITLES[activeRoute];
  const t = getTranslations(state.preferences.language);
  const locale = getLocale(state.preferences.language);
  const tz = state.preferences.timezone;
  const is24h = state.preferences.clockFormat === '24h';
  const timeStr = formatInTimezone(now, tz, locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !is24h,
  });
  const dateStr = formatInTimezone(now, tz, locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const showAvatarImg = Boolean(state.preferences.avatarUrl) && !avatarFailed;

  const handleNav = (id: NavRoute) => {
    setActiveRoute(id);
    setMobileMenuOpen(false);
    setQuickCaptureOpen(false);
  };

  const groups: Array<'core' | 'life' | 'mind'> = ['core', 'life', 'mind'];
  const layoutStyle = state.preferences.layoutStyle ?? 'sidebar';
  const showDesktopSidebar = layoutStyle === 'sidebar' || layoutStyle === 'rail';
  const isRail = layoutStyle === 'rail' || collapsed;

  const renderItems = (items: typeof NAV_ITEMS, compact: boolean) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = activeRoute === item.id;
      const label = t.nav[item.id] ?? item.label;
      return (
        <button
          key={item.id}
          onClick={() => handleNav(item.id)}
          title={compact ? label : undefined}
          aria-label={label}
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
          {!compact && <span className="truncate">{label}</span>}
        </button>
      );
    });

  return (
    <div className="ll-ui relative min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <PortalAtmosphere />

      {/* Desktop Sidebar / Compact Rail */}
      {showDesktopSidebar && (
      <aside className={cn('ll-bar ll-sidebar hidden lg:flex flex-col shrink-0 sticky top-0 z-40 h-screen border-r border-[var(--border-subtle)] transition-[width] duration-200', isRail ? 'w-[72px]' : 'w-[240px]')}>
        <div className={cn('flex h-16 shrink-0 items-center border-b border-[var(--border-subtle)] px-4', isRail ? 'justify-center px-0' : 'justify-between')}>
          {!isRail && (
            <button onClick={() => handleNav('overview')} className="flex items-center gap-2.5">
              <LifelineLogo className="h-8 w-8" />
              <span className="font-hero text-sm font-extrabold tracking-[0.14em]">LIFELINE</span>
            </button>
          )}
          {layoutStyle === 'rail' ? (
            <button onClick={() => handleNav('overview')} aria-label="LIFELINE Home" className="flex items-center justify-center">
              <LifelineLogo className="h-8 w-8" />
            </button>
          ) : (
            <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text-primary)]">
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto p-3">
          {groups.map((grp) => (
            <div key={grp} className="space-y-0.5">
              {!isRail && <div className="px-3 pb-1 text-xs font-medium text-[var(--text-muted)]">{t.groups[grp] ?? GROUP_LABELS[grp]}</div>}
              {renderItems(NAV_ITEMS.filter((item) => item.group === grp), isRail)}
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <button onClick={() => handleNav('settings')} aria-label="Profile and settings" className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-cyan/[0.06]', isRail && 'justify-center')}>
            {showAvatarImg ? (
              <img
                src={state.preferences.avatarUrl!}
                alt={state.preferences.displayName}
                onError={() => setAvatarFailed(true)}
                className="h-9 w-9 shrink-0 rounded-full object-cover border border-cyan/40 shadow-[0_0_0_2px_rgb(var(--accent-cyan)/0.14)]"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan/40 bg-cyan/15 text-xs font-bold text-cyan">
                {state.preferences.displayName.slice(0, 1).toUpperCase()}
              </span>
            )}
            {!isRail && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{state.preferences.displayName}</span>
                <span className="block truncate text-xs text-[var(--text-muted)]">{state.isDemoData ? 'Demo space' : state.preferences.email}</span>
              </span>
            )}
          </button>
        </div>
      </aside>
      )}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.22, ease: 'easeOut' }} className="ll-bar ll-sidebar relative z-10 flex h-full w-72 max-w-[84vw] flex-col border-r border-[var(--border-subtle)] p-3">
              <div className="mb-3 flex items-center justify-between px-3 py-1">
                <div className="flex items-center gap-2.5">
                  <LifelineLogo className="h-7 w-7" />
                  <span className="font-hero text-sm font-extrabold tracking-[0.14em]">LIFELINE</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/[0.06]"><X className="h-4 w-4" /></button>
              </div>
              <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto">{renderItems(NAV_ITEMS, false)}</nav>
              <div className="border-t border-[var(--border-subtle)] pt-3 mt-2">
                <button
                  onClick={() => handleNav('settings')}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-cyan/[0.06]"
                >
                  {showAvatarImg ? (
                    <img
                      src={state.preferences.avatarUrl!}
                      alt={state.preferences.displayName}
                      onError={() => setAvatarFailed(true)}
                      className="h-9 w-9 shrink-0 rounded-full object-cover border border-cyan/40"
                    />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan/40 bg-cyan/15 text-xs font-bold text-cyan">
                      {state.preferences.displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{state.preferences.displayName}</span>
                    <span className="block truncate text-xs text-[var(--text-muted)]">{state.isDemoData ? 'Demo space' : state.preferences.email}</span>
                  </span>
                </button>
              </div>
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
            {!showDesktopSidebar && (
              <button
                onClick={() => handleNav('overview')}
                className="hidden lg:flex items-center gap-2 pr-3 mr-1 border-r border-[var(--border-subtle)] shrink-0"
              >
                <LifelineLogo className="h-7 w-7" />
                <span className="font-hero text-sm font-extrabold tracking-[0.14em]">LIFELINE</span>
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="font-display font-semibold text-base md:text-lg truncate">
                  {state.preferences.language && state.preferences.language !== 'en' ? t.nav[activeRoute] : meta.title}
                </h1>
                {state.isDemoData && activeRoute !== 'settings' && (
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
              <span>{t.searchPlaceholder}</span>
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
            <button
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className={cn(
                'p-2 rounded-xl border bg-white/[0.04] hover:bg-white/[0.09] transition-colors relative',
                notifOpen ? 'border-cyan/40 bg-cyan/10' : 'border-[var(--border-subtle)]',
              )}
            >
              <Bell className={cn('w-4 h-4', notifOpen ? 'text-cyan' : 'text-[var(--text-secondary)]')} />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00F0FF]" />
              )}
            </button>

            {/* Quick Add */}
            <button
              onClick={() => setQuickCaptureOpen(true)}
              className="lifeline-btn-primary py-2 px-3 md:px-4 text-xs md:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t.quickCapture}</span>
            </button>
          </div>
        </header>

        {/* Optional Top Command Navigation Bar (when layoutStyle === 'topbar') */}
        {layoutStyle === 'topbar' && (
          <nav
            aria-label="Top navigation"
            className="hidden lg:flex items-center gap-1 px-6 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl overflow-x-auto sticky top-16 z-20"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    'shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border',
                    active
                      ? 'bg-cyan/[0.12] border-cyan/30 text-cyan font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-cyan/[0.06] hover:text-[var(--text-primary)]',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Page Body */}
        <main className={cn('flex-1 px-4 md:px-7 py-5 md:py-7 pb-24 max-w-[1480px] w-full mx-auto', layoutStyle === 'dock' ? 'lg:pb-28' : 'lg:pb-10')}>
          {children}
        </main>
      </div>

      {/* Right-to-Left Notifications Sidebar */}
      <AnimatePresence>
        {notifOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setNotifOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Notifications"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="ll-bar ll-sidebar relative z-10 flex h-full w-[min(23rem,90vw)] flex-col border-l border-[var(--border-subtle)] shadow-panel"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan/15 border border-cyan/30">
                    <Bell className="h-4 w-4 text-cyan" />
                  </span>
                  <div>
                    <h2 className="font-hero text-sm font-bold leading-tight">{t.notifications}</h2>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {notifications.length === 0
                        ? t.allCaughtUp
                        : `${notifications.length} ${notifications.length === 1 ? 'update' : 'updates'}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {notifications.length > 0 && (
                    <button
                      onClick={() => setNotifications([])}
                      className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-cyan hover:bg-cyan/[0.08] transition-colors"
                    >
                      {t.clearAll}
                    </button>
                  )}
                  <button
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-xl p-2 text-[var(--text-secondary)] hover:bg-cyan/[0.06] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan/10 border border-cyan/25 mb-3">
                      <Bell className="h-5 w-5 text-cyan" />
                    </span>
                    <p className="font-hero text-sm font-bold text-[var(--text-primary)]">
                      No notifications
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      You&apos;re all caught up.
                    </p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="p-4 rounded-2xl bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[var(--text-primary)]">
                          {n.title}
                        </span>
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" />
                      </div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">{n.body}</p>
                      <button
                        onClick={() => {
                          handleNav(n.route);
                          setNotifOpen(false);
                        }}
                        className="text-xs font-semibold text-cyan hover:underline"
                      >
                        {n.actionLabel}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Floating Glass Bottom Dock (when layoutStyle === 'dock') */}
      {layoutStyle === 'dock' && (
        <nav
          aria-label="Floating dock"
          className="ll-bar hidden lg:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-40 items-center gap-1 px-2.5 py-2 rounded-full bg-[var(--bg-glass)] backdrop-blur-2xl border border-[var(--border-strong)] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.55)]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  'group relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 hover:-translate-y-1 hover:scale-110',
                  active
                    ? 'bg-cyan/[0.16] text-cyan border border-cyan/35 shadow-[0_6px_18px_-6px_rgb(var(--accent-cyan)/0.65)]'
                    : 'text-[var(--text-secondary)] hover:bg-cyan/[0.08] hover:text-[var(--text-primary)]',
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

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
