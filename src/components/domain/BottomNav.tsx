import React, { Suspense, lazy, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  Flag,
  Home,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';

const BottomSheet = lazy(() =>
  import('../ui/BottomSheet').then((mod) => ({ default: mod.BottomSheet }))
);

export const BottomNav: React.FC = () => {
  const { t } = useI18n();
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
        aria-label={t('app.name')}
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] rounded-t-[20px] border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-6px_24px_-8px_rgba(14,90,99,0.12)] backdrop-blur-md"
      >
        <div className="grid grid-cols-5 items-stretch px-2 py-1.5">
          {primaryTabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1 text-[0.75rem] transition-all',
                  isActive
                    ? 'bg-[var(--primary-soft)]/70 font-bold text-[var(--primary)]'
                    : 'font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60 hover:text-[var(--text-primary)]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                      isActive && 'bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
                    )}
                  >
                    <Icon
                      className="h-5 w-5 shrink-0"
                      strokeWidth={isActive ? 2.25 : 1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="max-w-full truncate leading-tight">{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-current={isSecondaryRoute ? 'page' : undefined}
            className={cn(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1 text-[0.75rem] transition-all cursor-pointer',
              drawerOpen || isSecondaryRoute
                ? 'bg-[var(--primary-soft)]/70 font-bold text-[var(--primary)]'
                : 'font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60 hover:text-[var(--text-primary)]'
            )}
          >
            <span
              className={cn(
                'inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                (drawerOpen || isSecondaryRoute) && 'bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
              )}
            >
              <Menu className="h-5 w-5 shrink-0" strokeWidth={drawerOpen || isSecondaryRoute ? 2.25 : 1.75} aria-hidden="true" />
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
            <div className="flex flex-col gap-2">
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
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </BottomSheet>
        </Suspense>
      )}
    </>
  );
};
