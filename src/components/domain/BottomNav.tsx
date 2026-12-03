import React, { Suspense, lazy, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import * as m from 'motion/react-m';
import {
  Compass,
  Flag,
  HelpCircle,
  Home,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useOptionalTour } from '../../context/TourContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';

const BottomSheet = lazy(() =>
  import('../ui/BottomSheet').then((mod) => ({ default: mod.BottomSheet }))
);

export const BottomNav: React.FC = () => {
  const { t } = useI18n();
  const { safetyLevel } = useApp();
  const tour = useOptionalTour();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isSecondaryRoute =
    location.pathname === '/settings' || location.pathname === '/onboarding';

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const primaryTabs = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/routes', label: t('nav.routes'), icon: Compass, end: false },
    { to: '/report', label: t('nav.reportShort'), icon: Flag, end: false },
    { to: '/safety', label: t('nav.safety'), icon: ShieldAlert, end: false },
  ];

  const secondaryItems = [
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
    },
    {
      to: '/onboarding',
      label: t('settings.replayOnboardingBtn'),
      icon: ShieldCheck,
    },
  ];

  return (
    <>
      <nav
        data-tour="main-nav"
        aria-label={t('app.name')}
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] rounded-t-[22px] border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_28px_-10px_rgba(15,18,38,0.12)] backdrop-blur-md"
      >
        <div className="grid grid-cols-5 items-stretch px-2 py-1.5">
          {primaryTabs.map(({ to, label, icon: Icon, end }) => {
            const showSafetyDot = to === '/safety' && (safetyLevel === 'yellow' || safetyLevel === 'red');
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1 text-[0.75rem] transition-colors',
                    isActive
                      ? 'font-bold text-[var(--brand-accent)]'
                      : 'font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative inline-flex h-7 w-12 items-center justify-center rounded-full">
                      {isActive && (
                        <m.span
                          layoutId="amin-nav-active-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[var(--brand-accent-soft)]"
                        />
                      )}
                      <Icon
                        className="relative z-10 h-5 w-5 shrink-0"
                        strokeWidth={isActive ? 2.25 : 1.75}
                        aria-hidden="true"
                      />
                      {showSafetyDot && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute end-2 top-1 z-20 h-2 w-2 rounded-full ring-2 ring-[var(--bg-canvas)]',
                            safetyLevel === 'red'
                              ? 'bg-[var(--alert)] motion-safe:animate-pulse'
                              : 'bg-[var(--status-vigilant)]'
                          )}
                        />
                      )}
                    </span>
                    <span className="max-w-full truncate leading-tight">{label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-current={isSecondaryRoute ? 'page' : undefined}
            className={cn(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1 text-[0.75rem] transition-colors cursor-pointer',
              drawerOpen || isSecondaryRoute
                ? 'font-bold text-[var(--brand-accent)]'
                : 'font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <span
              className={cn(
                'inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                (drawerOpen || isSecondaryRoute) && 'bg-[var(--brand-accent-soft)]'
              )}
            >
              <Menu
                className="h-5 w-5 shrink-0"
                strokeWidth={drawerOpen || isSecondaryRoute ? 2.25 : 1.75}
                aria-hidden="true"
              />
            </span>
            <span className="max-w-full truncate leading-tight">{t('nav.more')}</span>
          </button>
        </div>
      </nav>

      {drawerOpen && (
        <Suspense fallback={null}>
          <BottomSheet
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title={t('nav.secondaryTitle')}
            description={t('nav.secondarySubtitle')}
          >
            <div className="flex flex-col gap-2.5">
              {secondaryItems.map(({ to, label, icon: Icon }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate(to);
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-start text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--brand-accent)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{label}</span>
                </button>
              ))}
              {tour && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    tour.startTour();
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-start text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t('tour.takeTourBtn')}</span>
                </button>
              )}
            </div>
          </BottomSheet>
        </Suspense>
      )}
    </>
  );
};
