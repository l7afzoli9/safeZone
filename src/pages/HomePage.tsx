import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Compass, Flag, Layers, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { detectApproximateZone } from '../services/geo';
import { storage } from '../services/storage';
import { cn } from '../lib/cn';
import type { IncidentReport, StationRecord } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
  const [reportFilter, setReportFilter] = useState<'city' | 'paths'>('city');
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

  const reports = useMemo(() => {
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
  }, [allReports, reportFilter, recentPathZoneIds, zones, detectedCityKey]);

  if (appError) {
    return (
      <div className="px-4 py-6">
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
    <div className="flex flex-col gap-5 px-4 py-5">
      {/* Greeting & Quick Incident Report Hero */}
      <section className="flex flex-col gap-3">
        <p className="text-[0.9375rem] font-medium text-[var(--text-secondary)]">
          {t(greetingKey)}
        </p>

        <div
          style={{ background: 'var(--hero-gradient)' }}
          className="rounded-[var(--radius-lg)] p-4 text-white shadow-[var(--shadow-card)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-[1.25rem] font-extrabold leading-snug tracking-tight text-white">
                {t('home.quickReportTitle')}
              </h1>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-white/90">
                {t('home.quickReportDesc')}
              </p>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 text-white">
              <Flag className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>

          <Button
            variant="ghost"
            size="md"
            fullWidth
            onClick={() => navigate('/report')}
            className="mt-4 bg-white text-[var(--teal-700)] shadow-xs hover:bg-white/95 hover:text-[var(--teal-800)]"
          >
            <Flag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('home.quickReportCta')}</span>
          </Button>
        </div>
      </section>

      {/* Emergency Status Dropdown (Green / Yellow / Red) */}
      <SafetyStatusCard />

      {/* Emergency Official Numbers (19 & 177) */}
      <EmergencyCard onFindNearestStation={() => setNearestOpen(true)} />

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
        className="flex min-h-[64px] items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--bg-subtle)]/50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[1rem] font-bold text-[var(--text-primary)]">
                {t('routes.title')}
              </span>
              <Badge tone="primary">
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>{t('common.phase2Badge')}</span>
              </Badge>
            </div>
            <span className="block truncate text-[0.875rem] text-[var(--text-secondary)]">
              {t('heatmap.title')}
            </span>
          </div>
        </div>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-[var(--text-muted)] rtl:rotate-180"
          aria-hidden="true"
        />
      </Link>

      {/* Recent Reports Near You */}
      <section aria-labelledby="home-recent-title" className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 id="home-recent-title" className="text-[1.125rem] font-bold text-[var(--text-primary)]">
              {t('home.recentReportsTitle')}
            </h2>
            <p className="text-[0.875rem] text-[var(--text-secondary)]">
              {t('home.recentReportsSubtitle')}
            </p>
          </div>
          <Link
            to="/routes"
            className="inline-flex min-h-[44px] shrink-0 items-center text-[0.875rem] font-bold text-[var(--primary)] hover:underline"
          >
            {t('home.viewMapLink')}
          </Link>
        </div>

        <div
          role="group"
          aria-label={t('home.reportsFilterLabel')}
          className="inline-flex w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          <button
            type="button"
            aria-pressed={reportFilter === 'city'}
            onClick={() => setReportFilter('city')}
            className={cn(
              'inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[0.8125rem] font-bold transition-colors cursor-pointer',
              reportFilter === 'city'
                ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            )}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t('home.reportsFilterCity', { city: t(detectedCityKey) })}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={reportFilter === 'paths'}
            onClick={() => setReportFilter('paths')}
            className={cn(
              'inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-[0.8125rem] font-bold transition-colors cursor-pointer',
              reportFilter === 'paths'
                ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            )}
          >
            <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('home.reportsFilterPaths')}</span>
          </button>
        </div>

        {appLoading || reportsLoading ? (
          <LoadingListSkeleton count={3} />
        ) : reportsError ? (
          <ErrorState onRetry={() => void loadReports()} />
        ) : reports.length === 0 ? (
          reportFilter === 'paths' && recentPathZoneIds.length === 0 ? (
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
          <div className="flex flex-col gap-3">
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
