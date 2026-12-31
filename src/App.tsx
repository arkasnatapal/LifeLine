import { AnimatePresence, motion } from 'framer-motion';
import { LifelineProvider, useLifeline } from '@/store/LifelineContext';
import { AppShell } from '@/components/AppShell';
import { CommandPalette } from '@/components/CommandPalette';
import { QuickCaptureModal } from '@/components/QuickCaptureModal';
import { AiOrb } from '@/components/AiOrb';
import { ToastContainer } from '@/components/ToastContainer';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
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
import { CompanionPage } from '@/pages/CompanionPage';
import { SettingsPage } from '@/pages/SettingsPage';

function RouterView() {
  const { appView, activeRoute } = useLifeline();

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
      case 'companion':
        return <CompanionPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeRoute}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
      <CommandPalette />
      <QuickCaptureModal />
      <AiOrb />
      <ToastContainer />
    </AppShell>
  );
}

export function App() {
  return (
    <LifelineProvider>
      <RouterView />
    </LifelineProvider>
  );
}

export default App;
