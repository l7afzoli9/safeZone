import React, { Suspense, lazy, useState } from 'react';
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
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';

const BottomSheet = lazy(() =>
  import('../ui/BottomSheet').then((mod) => ({ default: mod.BottomSheet }))
);

export const DesktopNavRail: React.FC = () => {
  const { t, formatNumber } = useI18n();
  const { safetyLevel } = useApp();

  const items = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/routes', label: t('nav.routes'), icon: Compass, end: false },
    { to: '/report', label: t('nav.reportShort'), icon: Flag, end: false },
    { to: '/safety', label: t('nav.safety'), icon: ShieldAlert, end: false },
    { to: '/settings', label: t('nav.settings'), icon: Settings, end: false },
    { to: '/onboarding', label: t('settings.replayOnboardingBtn'), icon: ShieldCheck, end: false },
  ];

  const statusTone =
    safetyLevel === 'red'
      ? 'border-[var(--alert-border)] bg-[var(--alert-soft)] text-[var(--alert-soft-ink)]'
      : safetyLevel === 'yellow'
        ? 'border-[var(--status-vigilant-border)] bg-[var(--status-vigilant-soft)] text-[var(--status-vigilant-ink)]'
        : 'border-[var(--status-clear-border)] bg-[var(--status-clear-soft)] text-[var(--status-clear-ink)]';

  const statusDot =
    safetyLevel === 'red'
      ? 'bg-[var(--alert)] motion-safe:animate-pulse'
      : safetyLevel === 'yellow'
        ? 'bg-[var(--status-vigilant)]'
        : 'bg-[var(--status-clear)]';

  return (
    <aside
      aria-label={t('app.name')}
      className="hidden w-[236px] shrink-0 flex-col justify-between border-e border-[var(--border-subtle)] bg-[var(--bg-surface)] md:flex lg:w-[256px]"
    >
      <div className="sticky top-[61px] flex flex-col gap-6 p-4">
        <nav className="flex flex-col gap-1" aria-label={t('app.name')}>
          {items.map(({ to, label, icon: Icon, end }, idx) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'group flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-sm)] border-s-2 px-3 py-2 text-[0.875rem] leading-snug transition-colors',
                  isActive
                    ? 'border-s-[var(--primary)] bg-[var(--primary-soft)] font-bold text-[var(--primary-soft-ink)]'
                    : 'border-s-transparent font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                )
              }
            >
              <span className="tabular-nums w-5 shrink-0 text-[0.75rem] font-semibold opacity-65">
                {formatNumber(idx + 1, { minimumIntegerDigits: 2 })}
              </span>
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/safety"
          className={cn(
            'flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 py-2.5 text-[0.8125rem] font-semibold transition-opacity hover:opacity-90',
            statusTone
          )}
        >
          <span className="flex items-center gap-2">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', statusDot)} aria-hidden="true" />
            <span className="truncate">{t(`safetyStatus.options.${safetyLevel}`)}</span>
          </span>
          <span className="text-[0.75rem] underline underline-offset-2">{t('nav.safety')}</span>
        </NavLink>
      </div>
    </aside>
  );
};

export const BottomNav: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSecondaryRoute =
    location.pathname === '/settings' || location.pathname === '/onboarding';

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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      >
        <div className="grid grid-cols-5 items-stretch px-1">
          {primaryTabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[0.75rem] transition-colors',
                  isActive && !drawerOpen
                    ? 'font-bold text-[var(--primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )
              }
            >
              {({ isActive }) => {
                const active = isActive && !drawerOpen;
                return (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-3 top-0 h-[2px] transition-colors',
                        active ? 'bg-[var(--primary)]' : 'bg-transparent'
                      )}
                    />
                    <Icon
                      className="h-5 w-5 shrink-0"
                      strokeWidth={active ? 2.1 : 1.65}
                      aria-hidden="true"
                    />
                    <span className="max-w-full truncate leading-tight">{label}</span>
                  </>
                );
              }}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-current={isSecondaryRoute ? 'page' : undefined}
            className={cn(
              'relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[0.75rem] transition-colors hover:text-[var(--text-primary)] cursor-pointer',
              drawerOpen || isSecondaryRoute
                ? 'font-bold text-[var(--primary)]'
                : 'font-medium text-[var(--text-secondary)]'
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-x-3 top-0 h-[2px] transition-colors',
                drawerOpen || isSecondaryRoute ? 'bg-[var(--primary)]' : 'bg-transparent'
              )}
            />
            <Menu
              className="h-5 w-5 shrink-0"
              strokeWidth={drawerOpen || isSecondaryRoute ? 2.1 : 1.65}
              aria-hidden="true"
            />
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
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-start text-base font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
