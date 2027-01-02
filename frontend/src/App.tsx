import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { LifelineProvider, useLifeline } from '@/store/LifelineContext';
import { AppShell } from '@/components/AppShell';
import { CommandPalette } from '@/components/CommandPalette';
import { QuickCaptureModal } from '@/components/QuickCaptureModal';
import { AiOrb } from '@/components/AiOrb';
import { ToastContainer } from '@/components/ToastContainer';
import { DomTranslator } from '@/components/DomTranslator';
import { BrainPulsePopup } from '@/components/BrainPulsePopup';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { OverviewPage } from '@/pages/OverviewPage';
import { MyDayPage } from '@/pages/MyDayPage';
import { TimelinePage } from '@/pages/TimelinePage';
import { AcademicsPage } from '@/pages/AcademicsPage';
import { FitnessPage } from '@/pages/FitnessPage';
import { NutritionPage } from '@/pages/NutritionPage';
import { HealthPage } from '@/pages/HealthPage';
import { JournalPage } from '@/pages/JournalPage';
import { RelationshipsPage } from '@/pages/RelationshipsPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { IntelligencePage } from '@/pages/IntelligencePage';
import { CompanionPage } from '@/pages/CompanionPage';
import { SettingsPage } from '@/pages/SettingsPage';

const PAGE_TITLES: Record<string, string> = {
  overview: 'Life Overview',
  'my-day': 'My Day',
  timeline: 'Timeline',
  academics: 'Academics',
  fitness: 'Fitness',
  nutrition: 'Nutrition',
  health: 'Health & Wellness',
  journal: 'Personal Journal',
  relationships: 'Relationships',
  goals: 'Goals & Planning',
  analytics: 'Life Analytics',
  intelligence: 'Intelligence Engine',
  companion: 'AI Companion',
  settings: 'Settings',
};

function RouterView() {
  const { appView, activeRoute } = useLifeline();

  useEffect(() => {
    if (appView === 'landing') {
      document.title = 'LIFELINE — Your whole life, finally in sync.';
    } else if (appView === 'login') {
      document.title = 'Sign In — LIFELINE';
    } else if (appView === 'signup') {
      document.title = 'Create Account — LIFELINE';
    } else if (appView === 'onboarding') {
      document.title = 'Welcome — LIFELINE';
    } else {
      const label = PAGE_TITLES[activeRoute] ?? 'Life Overview';
      document.title = `${label} — LIFELINE`;
    }
    window.scrollTo({ top: 0 });
  }, [appView, activeRoute]);

  if (appView === 'landing') {
    return (
      <>
        <LandingPage />
        <ToastContainer />
      </>
    );
  }

  if (appView === 'login' || appView === 'signup') {
    return (
      <>
        <AuthPage mode={appView} />
        <ToastContainer />
      </>
    );
  }

  if (appView === 'onboarding') {
    return (
      <>
        <OnboardingPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return <OverviewPage />;
      case 'my-day':
        return <MyDayPage />;
      case 'timeline':
        return <TimelinePage />;
      case 'academics':
        return <AcademicsPage />;
      case 'fitness':
        return <FitnessPage />;
      case 'nutrition':
        return <NutritionPage />;
      case 'health':
        return <HealthPage />;
      case 'journal':
        return <JournalPage />;
      case 'relationships':
        return <RelationshipsPage />;
      case 'goals':
        return <GoalsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'intelligence':
        return <IntelligencePage />;
      case 'companion':
        return <CompanionPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <>
      <AppShell>
        <motion.div
          key={activeRoute}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AppShell>
      <CommandPalette />
      <QuickCaptureModal />
      <AiOrb />
      <BrainPulsePopup />
      <ToastContainer />
    </>
  );
}

export function App() {
  return (
    <LifelineProvider>
      <DomTranslator />
      <RouterView />
    </LifelineProvider>
  );
}

export default App;
