import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as m from 'motion/react-m';
import { ArrowUpRight, Compass, Flag, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { detectApproximateZone } from '../services/geo';
import { storage } from '../services/storage';
import { cn } from '../lib/cn';
import type { IncidentReport, StationRecord } from '../types';
import { Card } from '../components/ui/Card';
import { EmergencyCard } from '../components/domain/EmergencyButton';
import { SafetyStatusCard } from '../components/domain/SafetyStatusCard';
import { InstallHintCard } from '../components/domain/InstallHintCard';
import { ReportCard } from '../components/domain/ReportCard';
import { EmptyState, ErrorState, LoadingListSkeleton } from '../components/domain/EmptyState';

const NearestStationsSheet = lazy(() =>
  import('../components/domain/stations/NearestStationsSheet').then((m) => ({
    default: m.NearestStationsSheet,
  }))
);
const StationFlagForm = lazy(() =>
  import('../components/domain/stations/StationFlagForm').then((m) => ({
    default: m.StationFlagForm,
  }))
);
const StationSheet = lazy(() =>
  import('../components/domain/stations/StationSheet').then((m) => ({
    default: m.StationSheet,
  }))
);

export const HomePage: React.FC = () => {
  const { t } = useI18n();
  const { session, zones, loading: appLoading, error: appError, refreshAll } = useApp();
  const navigate = useNavigate();

  const [allReports, setAllReports] = useState<IncidentReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState<boolean>(true);
  const [reportsError, setReportsError] = useState<boolean>(false);
  const [reportFilter, setReportFilter] = useState<'city' | 'paths' | 'mine'>('city');
  const [detectedCityKey, setDetectedCityKey] = useState<string>('zones.cities.casablanca');

  const [nearestOpen, setNearestOpen] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationRecord | null>(null);
  const [stationSheetOpen, setStationSheetOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError(false);
    try {
      const list = await api.getReports();
      setAllReports(list);
    } catch {
      setReportsError(true);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!session?.location_consent || zones.length === 0) return;
    let cancelled = false;
    void detectApproximateZone(zones, true).then((zone) => {
      if (!cancelled && zone?.city_key) {
        setDetectedCityKey(zone.city_key);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [session?.location_consent, zones]);

  const recentPathZoneIds = useMemo(() => storage.getRecentPathZoneIds(), [allReports]);
  const myReports = useMemo(() => storage.getUserReports(), [allReports]);

  const reports = useMemo(() => {
    if (reportFilter === 'mine') {
      return myReports.filter((rep) => rep.status !== 'hidden').slice(0, 5);
    }
    if (reportFilter === 'paths') {
      if (recentPathZoneIds.length === 0) return [];
      const set = new Set(recentPathZoneIds);
      return allReports.filter((rep) => set.has(rep.zone_id)).slice(0, 3);
    }
    const cityZoneIds = new Set(
      zones.filter((z) => z.city_key === detectedCityKey).map((z) => z.id)
    );
    if (cityZoneIds.size === 0) return allReports.slice(0, 3);
    return allReports.filter((rep) => cityZoneIds.has(rep.zone_id)).slice(0, 3);
  }, [allReports, myReports, reportFilter, recentPathZoneIds, zones, detectedCityKey]);

  if (appError) {
    return (
      <div className="px-4 py-5">
        <ErrorState onRetry={() => void refreshAll()} />
      </div>
    );
  }

  const hour = new Date().getHours();
  const greetingKey =
    hour < 12
      ? 'home.greetingMorning'
      : hour < 18
        ? 'home.greetingAfternoon'
        : 'home.greetingEvening';

  return (
    <div className="flex flex-col gap-3.5 px-4 py-3.5">
      {/* Greeting & Signature Hero Quick-Report Card */}
      <section className="flex flex-col gap-2.5">
        <p className="text-[0.875rem] font-medium leading-snug text-[var(--text-secondary)]">
          {t(greetingKey)}
        </p>

        <Card
          variant="hero"
          data-tour="quick-report"
          className="relative overflow-hidden p-4"
        >
          <div aria-hidden="true" className="hero-halftone pointer-events-none absolute inset-0" />

          {/* AMIN A-Shield Logo Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 64 64"
            fill="none"
            className="pointer-events-none absolute -top-1 end-1 h-28 w-28 opacity-25 rtl-mirror"
          >
            <defs>
              <linearGradient id="heroLogoGrad" x1="14" y1="10" x2="50" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A5F3FC" />
                <stop offset="55%" stopColor="#C4B5FD" />
                <stop offset="100%" stopColor="#7C6BFF" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path
              d="M32 10L50 15.5V31.5C50 43.2 42.2 51.8 32 56C25.2 53.2 19.6 48.1 16.5 41.5L20.8 39.2C23.2 44.3 27.2 48.1 32 50.3C39.2 47 44.5 40.1 44.5 31.5V19.6L32 15.8L19.5 19.6V31.5C19.5 33.4 19.8 35.2 20.3 36.9L15.4 39.5C14.5 37 14 34.3 14 31.5V15.5L32 10Z"
              fill="url(#heroLogoGrad)"
            />
            <path
              d="M32 21L43.5 39.2L39.1 41.8L32 30.2L21.5 46.8L17.4 43.8L32 21Z"
              fill="url(#heroLogoGrad)"
            />
            <path
              d="M32 34.5L37.5 43.5L32 40.4L26.5 43.5L32 34.5Z"
              fill="url(#heroLogoGrad)"
            />
          </svg>

          <div className="relative z-10 flex flex-col">
            <h1 className="font-display text-[1.25rem] font-bold leading-snug text-white">
              {t('home.quickReportTitle')}
            </h1>
            <p className="mt-1 max-w-[30ch] text-[0.875rem] leading-snug text-indigo-100/90">
              {t('home.quickReportDesc')}
            </p>

            <button
              type="button"
              onClick={() => navigate('/report')}
              className="mt-3.5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[0.9375rem] font-bold text-[#231A7A] shadow-sm transition-transform active:scale-[0.97] hover:bg-white/95 cursor-pointer"
            >
              <Flag className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t('home.quickReportCta')}</span>
            </button>
          </div>
        </Card>
      </section>

      {/* Compact Safety Status Control (Green / Yellow / Red) */}
      <SafetyStatusCard />

      {/* Streamlined Official Emergency Numbers (19 & 177) */}
      <div data-tour="emergency-help">
        <EmergencyCard onFindNearestStation={() => setNearestOpen(true)} />
      </div>

      <InstallHintCard />

      {(nearestOpen || stationSheetOpen || flagOpen) && (
        <Suspense fallback={null}>
          <NearestStationsSheet
            open={nearestOpen}
            onOpenChange={setNearestOpen}
            onSelectStation={(st) => {
              setSelectedStation(st);
              setStationSheetOpen(true);
            }}
          />

          <StationSheet
            station={selectedStation}
            open={stationSheetOpen}
            onOpenChange={setStationSheetOpen}
            onReportProblem={(st) => {
              setSelectedStation(st);
              setStationSheetOpen(false);
              setFlagOpen(true);
            }}
          />

          <StationFlagForm
            station={selectedStation}
            open={flagOpen}
            onOpenChange={setFlagOpen}
          />
        </Suspense>
      )}

      {/* Quick Link to Merged Map & Itineraries */}
      <Link
        to="/routes"
        className="flex min-h-[62px] items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] active:scale-[0.99]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block font-display text-[1rem] font-bold text-[var(--text-primary)]">
              {t('routes.title')}
            </span>
            <span className="block truncate text-[0.8125rem] text-[var(--text-secondary)]">
              {t('heatmap.title')}
            </span>
          </div>
        </div>
        <ArrowUpRight
          className="h-5 w-5 shrink-0 text-[var(--text-muted)] rtl-mirror"
          aria-hidden="true"
        />
      </Link>

      {/* Recent Reports Near You */}
      <section aria-labelledby="home-recent-title" className="flex flex-col gap-2.5 pt-0.5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 id="home-recent-title" className="font-display text-[1.0625rem] font-bold text-[var(--text-primary)]">
              {t('home.recentReportsTitle')}
            </h2>
            <p className="text-[0.8125rem] text-[var(--text-secondary)]">
              {t('home.recentReportsSubtitle')}
            </p>
          </div>
          <Link
            to="/routes"
            className="inline-flex min-h-[44px] shrink-0 items-center text-[0.8125rem] font-bold text-[var(--brand-accent)] hover:underline"
          >
            {t('home.viewMapLink')}
          </Link>
        </div>

        <div
          data-tour="reports-filter"
          role="group"
          aria-label={t('home.reportsFilterLabel')}
          className="flex w-full gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          <button
            type="button"
            aria-pressed={reportFilter === 'city'}
            onClick={() => setReportFilter('city')}
            className={cn(
              'relative inline-flex min-h-[44px] flex-[1.25] min-w-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[0.75rem] font-bold transition-colors cursor-pointer',
              reportFilter === 'city'
                ? 'text-[var(--brand-accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {reportFilter === 'city' && (
              <m.span
                layoutId="amin-home-report-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] shadow-xs"
              />
            )}
            <MapPin className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10 truncate">
              {t('home.reportsFilterCity', { city: t(detectedCityKey) })}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={reportFilter === 'paths'}
            onClick={() => setReportFilter('paths')}
            className={cn(
              'relative inline-flex min-h-[44px] flex-1 min-w-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[0.75rem] font-bold transition-colors cursor-pointer',
              reportFilter === 'paths'
                ? 'text-[var(--brand-accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {reportFilter === 'paths' && (
              <m.span
                layoutId="amin-home-report-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] shadow-xs"
              />
            )}
            <Navigation className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10 truncate">{t('home.reportsFilterPaths')}</span>
          </button>

          <button
            type="button"
            aria-pressed={reportFilter === 'mine'}
            onClick={() => setReportFilter('mine')}
            className={cn(
              'relative inline-flex min-h-[44px] flex-1 min-w-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[0.75rem] font-bold transition-colors cursor-pointer',
              reportFilter === 'mine'
                ? 'text-[var(--brand-accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {reportFilter === 'mine' && (
              <m.span
                layoutId="amin-home-report-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] shadow-xs"
              />
            )}
            <Flag className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10 truncate">{t('home.reportsFilterMine')}</span>
          </button>
        </div>

        {appLoading || reportsLoading ? (
          <LoadingListSkeleton count={3} />
        ) : reportsError ? (
          <ErrorState onRetry={() => void loadReports()} />
        ) : reports.length === 0 ? (
          reportFilter === 'mine' ? (
            <EmptyState
              icon={<Flag className="h-6 w-6" aria-hidden="true" />}
              title={t('home.emptyMineTitle')}
              description={t('home.emptyMineDesc')}
              actionLabel={t('home.quickReportCta')}
              onAction={() => navigate('/report')}
            />
          ) : reportFilter === 'paths' && recentPathZoneIds.length === 0 ? (
            <EmptyState
              icon={<Navigation className="h-6 w-6" aria-hidden="true" />}
              title={t('home.emptyPathsTitle')}
              description={t('home.emptyPathsDesc')}
              actionLabel={t('home.planRouteCta')}
              onAction={() => navigate('/routes')}
            />
          ) : (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
              title={t('home.emptyReportsTitle')}
              description={t('home.emptyReportsDesc')}
            />
          )
        ) : (
          <div className="flex flex-col gap-2.5">
            {reports.map((rep) => (
              <ReportCard
                key={rep.id}
                report={rep}
                zone={zones.find((z) => z.id === rep.zone_id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
