import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Compass, Flag, Layers, Navigation, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import type { IncidentReport, StationRecord } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmergencyCard } from '../components/domain/EmergencyButton';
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
  const { activeTrip, zones, loading: appLoading, error: appError, refreshAll } = useApp();
  const navigate = useNavigate();

  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState<boolean>(true);
  const [reportsError, setReportsError] = useState<boolean>(false);

  const [nearestOpen, setNearestOpen] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationRecord | null>(null);
  const [stationSheetOpen, setStationSheetOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError(false);
    try {
      const list = await api.getReports();
      setReports(list.slice(0, 3));
    } catch {
      setReportsError(true);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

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
      {/* Greeting & Primary Share Trip Hero + Quick Incident Report */}
      <section aria-labelledby="home-hero-title" className="flex flex-col gap-3">
        <p className="text-[0.9375rem] font-medium text-[var(--text-secondary)]">
          {t(greetingKey)}
        </p>

        <Card
          className="border-transparent text-white shadow-[var(--shadow-elevated)]"
          style={{ background: 'var(--hero-gradient)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 id="home-hero-title" className="text-[1.375rem] font-extrabold leading-tight">
                {activeTrip ? t('home.activeTripBannerTitle') : t('home.heroTitle')}
              </h1>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-white/90">
                {activeTrip ? t('home.activeTripBannerDesc') : t('home.heroDesc')}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Navigation className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <Button
            size="lg"
            fullWidth
            onClick={() => navigate(activeTrip ? '/trip/active' : '/trip/new')}
            className="mt-4 bg-white text-[#0E5A63] hover:bg-white/90"
          >
            <Navigation className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{activeTrip ? t('home.viewTripCta') : t('home.shareTripCta')}</span>
          </Button>
        </Card>

        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => navigate('/report')}
        >
          <Flag className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
          <span>{t('home.quickReportTitle')}</span>
        </Button>
      </section>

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

        {appLoading || reportsLoading ? (
          <LoadingListSkeleton count={3} />
        ) : reportsError ? (
          <ErrorState onRetry={() => void loadReports()} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
            title={t('home.emptyReportsTitle')}
            description={t('home.emptyReportsDesc')}
          />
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
