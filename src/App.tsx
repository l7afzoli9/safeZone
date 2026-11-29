import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider, useI18n } from './i18n';
import { AppProvider, useApp } from './context/AppContext';
import { AppHeader } from './components/domain/AppHeader';
import { BottomNav } from './components/domain/BottomNav';
import { LoadingListSkeleton } from './components/domain/EmptyState';
import { HomePage } from './pages/HomePage';
import { OnboardingPage } from './pages/OnboardingPage';

const AppToaster = lazy(() =>
  import('./components/ui/Toast').then((mod) => ({ default: mod.AppToaster }))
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
  const hasMountedRef = useRef(false);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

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
    return <Navigate to="/onboarding" state={{ fromSeedRedirect: true }} replace />;
  }

  const navState = location.state as { fromSeedRedirect?: boolean } | null;
  if (session?.onboarding_completed && isOnboardingRoute && navState?.fromSeedRedirect) {
    return <Navigate to="/" replace />;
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
            initial={hasMountedRef.current ? { opacity: 0.94 } : false}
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
  const [toasterReady, setToasterReady] = useState(false);

  useEffect(() => {
    const activate = () => setToasterReady(true);
    const id = window.setTimeout(activate, 4500);
    window.addEventListener('amin:urgent-toast', activate, { once: true });
    window.addEventListener('pointerdown', activate, { once: true, passive: true });
    window.addEventListener('keydown', activate, { once: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('amin:urgent-toast', activate);
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
    };
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <I18nProvider>
            <AppProvider>
              <BrowserRouter>
                {toasterReady && (
                  <Suspense fallback={null}>
                    <AppToaster />
                  </Suspense>
                )}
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
