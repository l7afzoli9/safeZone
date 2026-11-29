import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider, useI18n } from './i18n';
import { AppProvider, useApp } from './context/AppContext';
import { AppToaster } from './components/ui/Toast';
import { AppHeader } from './components/domain/AppHeader';
import { BottomNav } from './components/domain/BottomNav';
import { LoadingListSkeleton } from './components/domain/EmptyState';

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((mod) => ({ default: mod.OnboardingPage }))
);
const HomePage = lazy(() =>
  import('./pages/HomePage').then((mod) => ({ default: mod.HomePage }))
);
const ReportIncidentPage = lazy(() =>
  import('./pages/ReportIncidentPage').then((mod) => ({ default: mod.ReportIncidentPage }))
);
const HeatMapScreen = lazy(() =>
  import('./pages/HeatMapScreen').then((mod) => ({ default: mod.HeatMapScreen }))
);
const StartTripPage = lazy(() =>
  import('./pages/StartTripPage').then((mod) => ({ default: mod.StartTripPage }))
);
const ActiveTripPage = lazy(() =>
  import('./pages/ActiveTripPage').then((mod) => ({ default: mod.ActiveTripPage }))
);
const TripStatusPage = lazy(() =>
  import('./pages/TripStatusPage').then((mod) => ({ default: mod.TripStatusPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((mod) => ({ default: mod.SettingsPage }))
);

const AppShellRoutes: React.FC = () => {
  const { t, dir } = useI18n();
  const { session, loading } = useApp();
  const location = useLocation();
  const isOnboardingRoute = location.pathname === '/onboarding';

  if (loading && !session) {
    return (
      <div className="app-shell" dir={dir}>
        <AppHeader />
        <main id="main-content" className="flex-1 px-4 py-6">
          <LoadingListSkeleton count={3} />
        </main>
      </div>
    );
  }

  if (session && !session.onboarding_completed && !isOnboardingRoute && location.pathname === '/') {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="app-shell" dir={dir}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-2 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-[var(--primary-ink)]"
      >
        {t('app.skipToContent')}
      </a>

      <AppHeader />

      <main
        id="main-content"
        className={isOnboardingRoute ? 'flex flex-1 flex-col' : 'safe-pb flex-1'}
      >
        <Suspense
          fallback={
            <div className="px-4 py-6">
              <LoadingListSkeleton count={3} />
            </div>
          }
        >
          <m.div
            key={location.pathname}
            initial={{ opacity: 0.94 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-1 flex-col"
          >
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/" element={<HomePage />} />
              <Route path="/trip/new" element={<StartTripPage />} />
              <Route path="/trip/active" element={<ActiveTripPage />} />
              <Route path="/t/:token" element={<TripStatusPage />} />
              <Route path="/report" element={<ReportIncidentPage />} />
              <Route path="/routes" element={<HeatMapScreen />} />
              <Route path="/zones" element={<Navigate to="/routes" replace />} />
              <Route path="/map" element={<Navigate to="/routes" replace />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </m.div>
        </Suspense>
      </main>

      {!isOnboardingRoute && <BottomNav />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <I18nProvider>
            <AppProvider>
              <BrowserRouter>
                <AppToaster />
                <AppShellRoutes />
              </BrowserRouter>
            </AppProvider>
          </I18nProvider>
        </ThemeProvider>
      </MotionConfig>
    </LazyMotion>
  );
};

export default App;
