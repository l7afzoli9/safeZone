import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { FeatureCollection, Polygon } from 'geojson';
import {
  ArrowRight,
  Flag,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { detectApproximateZone } from '../services/geo';
import { storage } from '../services/storage';
import { cn } from '../lib/cn';
import type {
  IncidentReport,
  NeighborhoodProperties,
  RouteHintPreset,
  StationRecord,
} from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmergencyCard } from '../components/domain/EmergencyButton';
import { SafetyStatusCard } from '../components/domain/SafetyStatusCard';
import { InstallHintCard } from '../components/domain/InstallHintCard';
import { ReportCard } from '../components/domain/ReportCard';
import { EmptyState, ErrorState, LoadingListSkeleton } from '../components/domain/EmptyState';
import { HomeAtlasPreview } from '../components/domain/HomeAtlasPreview';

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
  const { t, formatNumber } = useI18n();
  const {
    session,
    zones,
    minDisplayThreshold,
    loading: appLoading,
    error: appError,
    refreshAll,
  } = useApp();
  const navigate = useNavigate();

  const [allReports, setAllReports] = useState<IncidentReport[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<FeatureCollection<
    Polygon,
    NeighborhoodProperties
  > | null>(null);
  const [presets, setPresets] = useState<RouteHintPreset[]>([]);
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
    void api.getNeighborhoodsGeoJson().then(setNeighborhoods).catch(() => {});
    void api.getRoutePresets().then(setPresets).catch(() => {});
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
      <div className="px-4 py-6 sm:px-6">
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
    <div className="flex flex-col gap-6 px-4 py-5 sm:px-6 lg:px-7 lg:py-7">
      {/* Editorial Masthead Section */}
      <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.8125rem] font-semibold text-[var(--text-muted)]">
            {t(greetingKey)}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">
              <MapPin className="h-3 w-3 text-[var(--primary)]" aria-hidden="true" />
              <span>{t(detectedCityKey)}</span>
            </Badge>
            <Link
              to="/settings"
              className="inline-flex min-h-[26px] items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[0.75rem] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {session?.location_consent ? t('home.consentActive') : t('home.consentOff')}
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="min-w-0 max-w-[54ch]">
            <h1 className="font-editorial text-[1.75rem] font-bold leading-[1.15] text-[var(--text-primary)] sm:text-[2.125rem]">
              {t('home.mastheadTitle')}
            </h1>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--text-secondary)]">
              {t('home.mastheadLead')}
            </p>
          </div>

          <Button
            variant="accent"
            size="lg"
            className="w-full shrink-0 md:w-auto"
            onClick={() => navigate('/report')}
          >
            <Flag className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            <span>{t('home.quickReportCta')}</span>
            <ArrowRight className="h-4 w-4 rtl-mirror" strokeWidth={1.85} aria-hidden="true" />
          </Button>
        </div>
      </header>

      {/* Main Responsive Field Guide Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Primary Column: Safety Status, Emergency Dispatch, Cartographic Preview */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-wider text-[var(--text-muted)] rtl:normal-case">
              <span className="tabular-nums text-[var(--accent)]">
                {formatNumber(1, { minimumIntegerDigits: 2 })}
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
            </div>
            <SafetyStatusCard />
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-wider text-[var(--text-muted)] rtl:normal-case">
              <span className="tabular-nums text-[var(--alert)]">
                {formatNumber(2, { minimumIntegerDigits: 2 })}
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
            </div>
            <EmergencyCard onFindNearestStation={() => setNearestOpen(true)} />
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-wider text-[var(--text-muted)] rtl:normal-case">
              <span className="tabular-nums text-[var(--primary)]">
                {formatNumber(3, { minimumIntegerDigits: 2 })}
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
            </div>
            <HomeAtlasPreview
              zones={zones}
              neighborhoods={neighborhoods}
              presets={presets}
              minDisplayThreshold={minDisplayThreshold}
            />
          </section>
        </div>

        {/* Secondary Column: Install Notice + Recent Field Dispatches */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <InstallHintCard />

          <section aria-labelledby="home-recent-title" className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[0.75rem] font-bold uppercase tracking-wider text-[var(--text-muted)] rtl:normal-case">
              <span className="tabular-nums text-[var(--accent)]">
                {formatNumber(4, { minimumIntegerDigits: 2 })}
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2
                  id="home-recent-title"
                  className="font-editorial text-[1.25rem] font-bold leading-snug text-[var(--text-primary)]"
                >
                  {t('home.recentReportsTitle')}
                </h2>
                <p className="mt-0.5 text-[0.875rem] text-[var(--text-secondary)]">
                  {t('home.recentReportsSubtitle')}
                </p>
              </div>
              <Link
                to="/routes"
                className="inline-flex min-h-[44px] shrink-0 items-center text-[0.875rem] font-bold text-[var(--primary)] underline-offset-4 hover:underline"
              >
                {t('home.viewMapLink')}
              </Link>
            </div>

            {/* Underline Filter Bar */}
            <div
              role="group"
              aria-label={t('home.reportsFilterLabel')}
              className="flex flex-wrap border-b border-[var(--border-subtle)]"
            >
              <button
                type="button"
                aria-pressed={reportFilter === 'city'}
                onClick={() => setReportFilter('city')}
                className={cn(
                  'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[0.8125rem] transition-colors cursor-pointer',
                  reportFilter === 'city'
                    ? 'border-b-[var(--primary)] font-bold text-[var(--primary)]'
                    : 'border-b-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t('home.reportsFilterCity', { city: t(detectedCityKey) })}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={reportFilter === 'paths'}
                onClick={() => setReportFilter('paths')}
                className={cn(
                  'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[0.8125rem] transition-colors cursor-pointer',
                  reportFilter === 'paths'
                    ? 'border-b-[var(--primary)] font-bold text-[var(--primary)]'
                    : 'border-b-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('home.reportsFilterPaths')}</span>
              </button>
            </div>

            {appLoading || reportsLoading ? (
              <LoadingListSkeleton count={3} />
            ) : reportsError ? (
              <ErrorState onRetry={() => void loadReports()} />
            ) : reports.length === 0 ? (
              reportFilter === 'paths' && recentPathZoneIds.length === 0 ? (
                <EmptyState
                  icon={<Navigation className="h-5 w-5" aria-hidden="true" />}
                  title={t('home.emptyPathsTitle')}
                  description={t('home.emptyPathsDesc')}
                  actionLabel={t('home.planRouteCta')}
                  onAction={() => navigate('/routes')}
                />
              ) : (
                <EmptyState
                  icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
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
      </div>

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
    </div>
  );
};
