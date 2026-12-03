import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';
import { CheckCircle2, X } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider, useI18n } from './i18n';
import { AppProvider, useApp } from './context/AppContext';
import { TourProvider } from './context/TourContext';
import { hideNativeSplashScreen, setupNativeBackButton } from './lib/native';
import {
  dismissUrgentFallback,
  getUrgentFallbackSnapshot,
  markToasterFailed,
  subscribeUrgentFallback,
} from './components/ui/Toast';
import { AppHeader } from './components/domain/AppHeader';
import { BottomNav } from './components/domain/BottomNav';
import { LoadingListSkeleton } from './components/domain/EmptyState';
import { FirstLaunchLanguageGate } from './components/domain/FirstLaunchLanguageGate';
import { SpotlightTour } from './components/domain/SpotlightTour';
import { HomePage } from './pages/HomePage';
import { OnboardingPage } from './pages/OnboardingPage';

const AppToaster = lazy(() =>
  import('./components/ui/AppToaster').then((mod) => ({ default: mod.AppToaster }))
);

class ToasterErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(): void {
    markToasterFailed();
  }

  render(): React.ReactNode {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const UrgentToastFallbackBanner: React.FC = () => {
  const { t, dir } = useI18n();
  const [snap, setSnap] = useState(() => getUrgentFallbackSnapshot());
  const [graceElapsed, setGraceElapsed] = useState(false);

  useEffect(() => {
    const update = () => setSnap(getUrgentFallbackSnapshot());
    update();
    return subscribeUrgentFallback(update);
  }, []);

  useEffect(() => {
    if (snap.messages.length === 0 || snap.mounted || snap.failed) {
      setGraceElapsed(false);
      return;
    }
    const id = window.setTimeout(() => setGraceElapsed(true), 300);
    return () => window.clearTimeout(id);
  }, [snap.messages.length, snap.mounted, snap.failed]);

  if (snap.messages.length === 0 || (snap.mounted && !snap.failed)) {
    return null;
  }
  if (!snap.failed && !graceElapsed) {
    return null;
  }

  const latest = snap.messages[snap.messages.length - 1];

  return (
    <div
      dir={dir}
      role="alert"
      aria-live="assertive"
      data-testid="urgent-toast-fallback"
      className="fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+64px)] z-50 mx-auto flex w-[calc(100%-2rem)] max-w-[398px] items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--primary)]/40 bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[0.875rem] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-elevated)]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
        <span>{latest.message}</span>
      </div>
      <button
        type="button"
        onClick={() => dismissUrgentFallback(latest.id)}
        aria-label={t('common.close')}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

const ReportIncidentPage = lazy(() =>
  import('./pages/ReportIncidentPage').then((mod) => ({ default: mod.ReportIncidentPage }))
);
const HeatMapScreen = lazy(() =>
  import('./pages/HeatMapScreen').then((mod) => ({ default: mod.HeatMapScreen }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((mod) => ({ default: mod.SettingsPage }))
);
const SafetyModePage = lazy(() =>
  import('./pages/SafetyModePage').then((mod) => ({ default: mod.SafetyModePage }))
);

const AppShellRoutes: React.FC = () => {
  const { t, dir, languageChosen } = useI18n();
  const { session, loading } = useApp();
  const location = useLocation();
  const isOnboardingRoute = location.pathname === '/onboarding';
  const hasMountedRef = useRef(false);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  if (!languageChosen) {
    return <FirstLaunchLanguageGate />;
  }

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

      <UrgentToastFallbackBanner />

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
              <Route path="/report" element={<ReportIncidentPage />} />
              <Route path="/safety" element={<SafetyModePage />} />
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
    void hideNativeSplashScreen();
    let cleanupBack = () => {};
    void setupNativeBackButton(() => window.location.pathname !== '/' && window.location.pathname !== '/onboarding').then(
      (unsub) => {
        cleanupBack = unsub;
      }
    );

    const activate = () => setToasterReady(true);
    const id = window.setTimeout(activate, 4500);
    window.addEventListener('amin:urgent-toast', activate, { once: true });
    window.addEventListener('pointerdown', activate, { once: true, passive: true });
    window.addEventListener('keydown', activate, { once: true });
    return () => {
      cleanupBack();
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
                  <ToasterErrorBoundary>
                    <Suspense fallback={null}>
                      <AppToaster />
                    </Suspense>
                  </ToasterErrorBoundary>
                )}
                <TourProvider>
                  <AppShellRoutes />
                  <SpotlightTour />
                </TourProvider>
              </BrowserRouter>
            </AppProvider>
          </I18nProvider>
        </ThemeProvider>
      </MotionConfig>
    </LazyMotion>
  );
};

export default App;
