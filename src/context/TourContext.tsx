import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from './AppContext';
import { useI18n } from '../i18n';
import { storage } from '../services/storage';

export type TourRoute = '/' | '/routes' | '/report' | '/safety';

export interface TourStep {
  id: string;
  target: string;
  route: TourRoute;
  titleKey: string;
  descriptionKey: string;
  preferredPlacement?: 'top' | 'bottom' | 'auto';
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'quick-report',
    target: 'quick-report',
    route: '/',
    titleKey: 'tour.steps.quickReport.title',
    descriptionKey: 'tour.steps.quickReport.description',
    preferredPlacement: 'bottom',
  },
  {
    id: 'emergency-help',
    target: 'emergency-help',
    route: '/',
    titleKey: 'tour.steps.emergencyHelp.title',
    descriptionKey: 'tour.steps.emergencyHelp.description',
    preferredPlacement: 'bottom',
  },
  {
    id: 'reports-filter',
    target: 'reports-filter',
    route: '/',
    titleKey: 'tour.steps.reportsFilter.title',
    descriptionKey: 'tour.steps.reportsFilter.description',
    preferredPlacement: 'top',
  },
  {
    id: 'routes-controls',
    target: 'routes-controls',
    route: '/routes',
    titleKey: 'tour.steps.routesControls.title',
    descriptionKey: 'tour.steps.routesControls.description',
    preferredPlacement: 'bottom',
  },
  {
    id: 'routes-planner',
    target: 'routes-planner',
    route: '/routes',
    titleKey: 'tour.steps.routesPlanner.title',
    descriptionKey: 'tour.steps.routesPlanner.description',
    preferredPlacement: 'top',
  },
  {
    id: 'report-wizard',
    target: 'report-wizard',
    route: '/report',
    titleKey: 'tour.steps.reportWizard.title',
    descriptionKey: 'tour.steps.reportWizard.description',
    preferredPlacement: 'bottom',
  },
  {
    id: 'safety-controls',
    target: 'safety-controls',
    route: '/safety',
    titleKey: 'tour.steps.safetyControls.title',
    descriptionKey: 'tour.steps.safetyControls.description',
    preferredPlacement: 'bottom',
  },
  {
    id: 'user-settings',
    target: 'user-settings',
    route: '/safety',
    titleKey: 'tour.steps.userSettings.title',
    descriptionKey: 'tour.steps.userSettings.description',
    preferredPlacement: 'bottom',
  },
] as const;

export interface TourContextValue {
  isOpen: boolean;
  currentStepIndex: number;
  steps: readonly TourStep[];
  startTour: () => void;
  closeTour: (markCompleted?: boolean) => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export const TourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { languageChosen } = useI18n();
  const { session, loading: appLoading, error: appError } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const autoTriggeredRef = useRef(false);

  const navigateToStepRoute = useCallback(
    (index: number) => {
      const targetRoute = TOUR_STEPS[index]?.route;
      if (targetRoute && window.location.pathname !== targetRoute) {
        navigate(targetRoute);
      }
    },
    [navigate]
  );

  const startTour = useCallback(() => {
    autoTriggeredRef.current = true;
    setCurrentStepIndex(0);
    setIsOpen(true);
    navigateToStepRoute(0);
  }, [navigateToStepRoute]);

  const closeTour = useCallback(
    (markCompleted = true) => {
      setIsOpen(false);
      if (markCompleted) {
        storage.setTourCompleted(true);
      }
      if (window.location.pathname !== '/') {
        navigate('/');
      }
    },
    [navigate]
  );

  const nextStep = useCallback(() => {
    if (currentStepIndex >= TOUR_STEPS.length - 1) {
      closeTour(true);
      return;
    }
    const nextIdx = currentStepIndex + 1;
    setCurrentStepIndex(nextIdx);
    navigateToStepRoute(nextIdx);
  }, [currentStepIndex, closeTour, navigateToStepRoute]);

  const prevStep = useCallback(() => {
    if (currentStepIndex <= 0) return;
    const prevIdx = currentStepIndex - 1;
    setCurrentStepIndex(prevIdx);
    navigateToStepRoute(prevIdx);
  }, [currentStepIndex, navigateToStepRoute]);

  const goToStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
      setCurrentStepIndex(clamped);
      navigateToStepRoute(clamped);
    },
    [navigateToStepRoute]
  );

  // Auto-launch once on first arrival at Home dashboard after onboarding
  useEffect(() => {
    if (autoTriggeredRef.current || isOpen) return;
    if (!languageChosen) return;
    if (!session?.onboarding_completed || appLoading || appError) return;
    if (location.pathname !== '/') return;
    if (storage.isTourCompleted()) return;

    const id = window.setTimeout(() => {
      if (autoTriggeredRef.current) return;
      const firstTarget = document.querySelector(`[data-tour="${TOUR_STEPS[0].target}"]`);
      if (firstTarget) {
        autoTriggeredRef.current = true;
        setCurrentStepIndex(0);
        setIsOpen(true);
      }
    }, 80);

    return () => window.clearTimeout(id);
  }, [languageChosen, session?.onboarding_completed, appLoading, appError, location.pathname, isOpen]);

  const value = useMemo<TourContextValue>(
    () => ({
      isOpen,
      currentStepIndex,
      steps: TOUR_STEPS,
      startTour,
      closeTour,
      nextStep,
      prevStep,
      goToStep,
    }),
    [isOpen, currentStepIndex, startTour, closeTour, nextStep, prevStep, goToStep]
  );

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
};

export function useOptionalTour(): TourContextValue | null {
  return useContext(TourContext);
}

export function useTour(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error('useTour must be used within TourProvider');
  }
  return ctx;
}
