import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { centerOfMass } from '@turf/turf';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  Eye,
  MapPin,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { TheftIcon } from '../components/ui/TheftIcon';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api, RateLimitError } from '../services/api';
import { storage } from '../services/storage';
import {
  getConsentedCurrentPosition,
  quantizeCoordinatesToZone,
  quantizeCoordinatesToZoneWithin,
} from '../services/geo';
import {
  GLOBAL_CUSTOM_ZONE_ID,
  reverseGeocodeWorldPlace,
  searchWorldPlaces,
} from '../services/geocoding';
import type { AreaType, IncidentType, RecentPlaceEntry, StationRecord, StreetProperties, TimeBucket } from '../types';
import type { FeatureCollection, LineString } from 'geojson';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { toast } from '../components/ui/Toast';
import { EmergencyBanner } from '../components/domain/EmergencyButton';
import { LocationConsentPrompt } from '../components/domain/LocationConsentPrompt';
import { ErrorState, LoadingListSkeleton } from '../components/domain/EmptyState';
import { cn } from '../lib/cn';

const ReportLocationMap = lazy(() =>
  import('../components/domain/ReportLocationMap').then((mod) => ({
    default: mod.ReportLocationMap,
  }))
);

interface PlaceSuggestion {
  id: string;
  label: string;
  sublabel: string;
  zoneId: string;
  areaType: AreaType;
  areaId: string;
  lat: number;
  lng: number;
  isExact: boolean;
}

const INCIDENT_TYPES: Array<{
  id: IncidentType;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'theft', icon: TheftIcon },
  { id: 'harassment', icon: ShieldAlert },
  { id: 'suspicious_activity', icon: Eye },
  { id: 'other', icon: AlertCircle },
];

const TIME_BUCKETS: TimeBucket[] = ['morning', 'afternoon', 'evening', 'night'];

export const ReportIncidentPage: React.FC = () => {
  const { language, t, dir } = useI18n();
  const { session, zones, loading, error, refreshAll, updateSession } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const paramAreaType = searchParams.get('areaType');
  const paramAreaId = searchParams.get('areaId');
  const paramZoneId = searchParams.get('zoneId');

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [incidentType, setIncidentType] = useState<IncidentType | null>(null);
  const [zoneId, setZoneId] = useState<string>(() => paramZoneId ?? '');
  const [selectedAreaType, setSelectedAreaType] = useState<AreaType>(() =>
    paramAreaType === 'street' ? 'street' : 'neighborhood'
  );
  const [selectedAreaId, setSelectedAreaId] = useState<string>(
    () => paramAreaId ?? paramZoneId ?? ''
  );
  const [preselectedStreetName, setPreselectedStreetName] = useState<string | null>(null);
  const [zoneQuery, setZoneQuery] = useState<string>('');

  useEffect(() => {
    if (paramZoneId && zones.some((z) => z.id === paramZoneId)) {
      setZoneId(paramZoneId);
      if (paramAreaType !== 'street') {
        setSelectedAreaType('neighborhood');
        setSelectedAreaId(paramZoneId);
      }
    } else if (paramAreaType === 'neighborhood' && paramAreaId && zones.some((z) => z.id === paramAreaId)) {
      setZoneId(paramAreaId);
      setSelectedAreaType('neighborhood');
      setSelectedAreaId(paramAreaId);
    }
  }, [paramZoneId, paramAreaType, paramAreaId, zones]);

  useEffect(() => {
    if (paramAreaType === 'street' && paramAreaId) {
      void api
        .getStreetsGeoJson()
        .then((geo) => {
          const match = geo.features.find((f) => f.properties.id === paramAreaId);
          if (match) {
            setPreselectedStreetName(
              language === 'ar' ? match.properties.name_ar : match.properties.name_fr
            );
            setSelectedAreaType('street');
            setSelectedAreaId(match.properties.id);
            if (!zoneId && zones.some((z) => z.id === match.properties.neighborhood_id)) {
              setZoneId(match.properties.neighborhood_id);
            }
          }
        })
        .catch(() => {});
    } else {
      setPreselectedStreetName(null);
    }
  }, [paramAreaType, paramAreaId, language, zones, zoneId]);
  const [timeBucket, setTimeBucket] = useState<TimeBucket | null>(null);
  const [exactCoords, setExactCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapPreviewCoords, setMapPreviewCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [exactLocationLabel, setExactLocationLabel] = useState<string>('');
  const [detectingExact, setDetectingExact] = useState<boolean>(false);
  const [streetsGeo, setStreetsGeo] = useState<FeatureCollection<LineString, StreetProperties> | null>(null);
  const [stationsList, setStationsList] = useState<StationRecord[]>([]);
  const [recentPlaces, setRecentPlaces] = useState<RecentPlaceEntry[]>(() =>
    storage.getRecentPlaces5Days()
  );
  const [worldSuggestions, setWorldSuggestions] = useState<PlaceSuggestion[]>([]);
  const [stepError, setStepError] = useState<string | null>(null);
  const [detecting, setDetecting] = useState<boolean>(false);
  const [consentPromptOpen, setConsentPromptOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    void api.getStreetsGeoJson().then(setStreetsGeo).catch(() => {});
    void api.getStations({ city: 'Casablanca' }).then((r) => setStationsList(r.stations)).catch(() => {});
  }, []);

  const buildSuggestionsForQuery = (queryText: string): PlaceSuggestion[] => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];
    const results: PlaceSuggestion[] = [];

    for (const z of zones) {
      const name = t(z.name_key);
      const city = t(z.city_key);
      if (
        name.toLowerCase().includes(q) ||
        city.toLowerCase().includes(q) ||
        z.zone_code.toLowerCase().includes(q)
      ) {
        results.push({
          id: `zone-${z.id}`,
          label: name,
          sublabel: city,
          zoneId: z.id,
          areaType: 'neighborhood',
          areaId: z.id,
          lat: z.center[0],
          lng: z.center[1],
          isExact: false,
        });
      }
    }

    if (streetsGeo) {
      for (const f of streetsGeo.features) {
        const label = language === 'ar' ? f.properties.name_ar : f.properties.name_fr;
        if (label.toLowerCase().includes(q)) {
          const c = centerOfMass(f);
          const [lng, lat] = c.geometry.coordinates;
          const parentZone = zones.find((z) => z.id === f.properties.neighborhood_id);
          results.push({
            id: `st-${f.properties.id}`,
            label,
            sublabel: parentZone ? t(parentZone.name_key) : t('zones.cities.casablanca'),
            zoneId: f.properties.neighborhood_id,
            areaType: 'street',
            areaId: f.properties.id,
            lat,
            lng,
            isExact: true,
          });
        }
      }
    }

    for (const st of stationsList) {
      const label = (language === 'ar' ? st.name_ar : st.name_fr) || st.name;
      if (label.toLowerCase().includes(q)) {
        const nearest = quantizeCoordinatesToZone(st.latitude, st.longitude, zones);
        if (nearest) {
          results.push({
            id: `station-${st.id}`,
            label,
            sublabel: t(nearest.name_key),
            zoneId: nearest.id,
            areaType: 'neighborhood',
            areaId: nearest.id,
            lat: st.latitude,
            lng: st.longitude,
            isExact: true,
          });
        }
      }
    }

    return results.slice(0, 5);
  };

  useEffect(() => {
    const q = zoneQuery.trim();
    if (q.length < 2) {
      setWorldSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void searchWorldPlaces(q, language, controller.signal).then((rows) => {
        if (controller.signal.aborted) return;
        setWorldSuggestions(
          rows.map((row) => {
            const nearZone = quantizeCoordinatesToZoneWithin(row.lat, row.lng, zones, 25);
            return {
              id: row.id,
              label: row.label,
              sublabel: row.sublabel || (nearZone ? t(nearZone.city_key) : ''),
              zoneId: nearZone?.id ?? GLOBAL_CUSTOM_ZONE_ID,
              areaType: 'neighborhood' as AreaType,
              areaId: nearZone?.id ?? GLOBAL_CUSTOM_ZONE_ID,
              lat: row.lat,
              lng: row.lng,
              isExact: true,
            };
          })
        );
      });
    }, 320);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [zoneQuery, language, zones, t]);

  const localSuggestions = useMemo<PlaceSuggestion[]>(
    () => buildSuggestionsForQuery(zoneQuery),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoneQuery, zones, streetsGeo, stationsList, language, t]
  );

  const placeSuggestions = useMemo<PlaceSuggestion[]>(() => {
    const merged = [...localSuggestions];
    const seen = new Set(merged.map((m) => `${m.label.toLowerCase()}:${m.lat.toFixed(2)}`));
    for (const w of worldSuggestions) {
      const sig = `${w.label.toLowerCase()}:${w.lat.toFixed(2)}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        merged.push(w);
      }
    }
    return merged.slice(0, 6);
  }, [localSuggestions, worldSuggestions]);

  const applyResolvedLocation = async (
    lat: number,
    lng: number,
    options: { exact: boolean; toastMode: 'approx' | 'exact' | 'none' }
  ) => {
    const nearZone = quantizeCoordinatesToZoneWithin(lat, lng, zones, 25);
    if (nearZone) {
      setZoneId(nearZone.id);
      setSelectedAreaType('neighborhood');
      setSelectedAreaId(nearZone.id);
      setMapPreviewCoords(
        options.exact ? { lat, lng } : { lat: nearZone.center[0], lng: nearZone.center[1] }
      );
      if (options.exact) {
        setExactCoords({ lat, lng });
        setExactLocationLabel(t(nearZone.name_key));
      } else {
        setExactCoords(null);
        setExactLocationLabel('');
      }
      storage.addRecentPlace({
        zoneId: nearZone.id,
        lat: options.exact ? Math.round(lat * 100) / 100 : nearZone.center[0],
        lng: options.exact ? Math.round(lng * 100) / 100 : nearZone.center[1],
      });
      setRecentPlaces(storage.getRecentPlaces5Days());
      setStepError(null);
      if (options.toastMode === 'approx') {
        toast.success(t('report.zoneDetectedToast', { zone: t(nearZone.name_key) }));
      } else if (options.toastMode === 'exact') {
        toast.success(t('report.exactLocationCaptured'));
      }
      return;
    }

    // Outside mapped city: preserve a ~1 km rounded position and a reverse-geocoded
    // place name worldwide. Coordinates are rounded before the geocoding request so
    // precise GPS is never transmitted to a third-party service.
    setZoneId(GLOBAL_CUSTOM_ZONE_ID);
    setSelectedAreaType('neighborhood');
    setSelectedAreaId(GLOBAL_CUSTOM_ZONE_ID);
    const coarseLat = Math.round(lat * 100) / 100;
    const coarseLng = Math.round(lng * 100) / 100;
    setExactCoords({ lat: coarseLat, lng: coarseLng });
    setMapPreviewCoords({ lat: coarseLat, lng: coarseLng });
    const coordFallback = `${coarseLat.toFixed(4)}, ${coarseLng.toFixed(4)}`;
    setExactLocationLabel(coordFallback);
    setStepError(null);

    const resolvedLabel = await reverseGeocodeWorldPlace(coarseLat, coarseLng, language);
    setExactLocationLabel(resolvedLabel);
    storage.addRecentPlace({
      zoneId: GLOBAL_CUSTOM_ZONE_ID,
      label: resolvedLabel,
      lat: coarseLat,
      lng: coarseLng,
    });
    setRecentPlaces(storage.getRecentPlaces5Days());
    if (options.toastMode === 'approx') {
      toast.success(t('report.zoneDetectedToast', { zone: resolvedLabel }));
    } else if (options.toastMode === 'exact') {
      toast.success(t('report.exactLocationCaptured'));
    }
  };

  const runZoneDetection = async (hasLocationConsent: boolean) => {
    setDetecting(true);
    try {
      const coords = await getConsentedCurrentPosition(hasLocationConsent);
      if (coords) {
        await applyResolvedLocation(coords.latitude, coords.longitude, {
          exact: false,
          toastMode: 'approx',
        });
      } else {
        toast.info(t('report.zoneDetectUnavailable'));
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleDetectZone = async () => {
    if (!session?.location_consent) {
      setConsentPromptOpen(true);
      return;
    }
    setConsentPromptOpen(false);
    await runZoneDetection(true);
  };

  const handleAllowLocationConsent = async () => {
    await updateSession({
      location_consent: true,
      consent_updated_at: new Date().toISOString(),
    });
    setConsentPromptOpen(false);
    await runZoneDetection(true);
  };

  const handleDetectExactLocation = async () => {
    if (!session?.location_consent) {
      setConsentPromptOpen(true);
      return;
    }
    setDetectingExact(true);
    try {
      const coords = await getConsentedCurrentPosition(true, {
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 0,
      });
      if (coords) {
        await applyResolvedLocation(coords.latitude, coords.longitude, {
          exact: true,
          toastMode: 'exact',
        });
      } else {
        toast.info(t('report.zoneDetectUnavailable'));
      }
    } finally {
      setDetectingExact(false);
    }
  };

  const handleNextFromStep1 = () => {
    if (!incidentType) {
      setStepError(t('report.requiredTypeError'));
      return;
    }
    setStepError(null);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (!zoneId) {
      setStepError(t('report.requiredZoneError'));
      return;
    }
    setStepError(null);
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentType) {
      setStep(1);
      setStepError(t('report.requiredTypeError'));
      return;
    }
    if (!zoneId) {
      setStep(2);
      setStepError(t('report.requiredZoneError'));
      return;
    }
    if (!timeBucket) {
      setStepError(t('report.requiredTimeError'));
      return;
    }

    setStepError(null);
    setSubmitting(true);
    try {
      await api.submitReport({
        zone_id: zoneId,
        area_type: selectedAreaType,
        area_id: selectedAreaId || zoneId,
        exact_lat: exactCoords?.lat ?? null,
        exact_lng: exactCoords?.lng ?? null,
        exact_location_label: exactLocationLabel.trim() || null,
        incident_type: incidentType,
        time_bucket: timeBucket,
      });
      storage.addRecentPlace({
        zoneId,
        label: exactLocationLabel.trim() || undefined,
        lat: exactCoords?.lat != null ? Math.round(exactCoords.lat * 100) / 100 : undefined,
        lng: exactCoords?.lng != null ? Math.round(exactCoords.lng * 100) / 100 : undefined,
      });
      setRecentPlaces(storage.getRecentPlaces5Days());
      // No refreshAll() here: the report is already persisted locally and read
      // back on the next fetch. Refreshing flips the whole page into the global
      // loading/error states and can hide this confirmation behind an error.
      storage.markInstallHintEligible();
      setStep(4);
    } catch (err) {
      if (err instanceof RateLimitError) {
        setStepError(t('report.rateLimitError', { max: err.maxPerHour }));
      } else {
        setStepError(t('common.errorDesc'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setStep(1);
    setIncidentType(null);
    setZoneId('');
    setSelectedAreaType('neighborhood');
    setSelectedAreaId('');
    setZoneQuery('');
    setExactCoords(null);
    setMapPreviewCoords(null);
    setExactLocationLabel('');
    setTimeBucket(null);
    setConsentPromptOpen(false);
    setStepError(null);
  };

  const activeZone = zones.find((z) => z.id === zoneId);

  if (loading) {
    return (
      <div className="px-4 py-5">
        <LoadingListSkeleton count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-5">
        <ErrorState onRetry={() => void refreshAll()} />
      </div>
    );
  }

  return (
    <div data-tour="report-wizard" className="flex flex-col gap-4 px-4 py-4">
      {step <= 3 && (
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-[1.375rem] font-bold text-[var(--text-primary)]">
            {t('report.title')}
          </h1>
          <span className="font-mono-tabular inline-flex min-h-[28px] items-center rounded-full border border-[var(--border-subtle)] bg-[var(--brand-accent-soft)] px-3 text-[0.75rem] font-bold text-[var(--brand-accent-ink)]">
            {t('report.stepLabel', { current: step, total: 3 })}
          </span>
        </div>
      )}

      {step <= 3 && (
        <div className="grid grid-cols-3 gap-2" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={cn(
                'h-1.5 rounded-full transition-colors duration-200',
                idx <= step ? 'bg-[var(--brand-accent)]' : 'bg-[var(--border-strong)]/60'
              )}
            />
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 1 && (
          <m.div
            key="step1"
            initial={{ opacity: 0, x: dir === 'rtl' ? -12 : 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir === 'rtl' ? 12 : -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            <div>
              <h2 className="text-[1.125rem] font-bold text-[var(--text-primary)]">
                {t('report.step1Title')}
              </h2>
              <p className="mt-0.5 text-[0.9375rem] text-[var(--text-secondary)]">
                {t('report.step1Subtitle')}
              </p>
            </div>

            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={t('report.step1Title')}>
              {INCIDENT_TYPES.map(({ id, icon: Icon }) => {
                const selected = incidentType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setIncidentType(id);
                      setStepError(null);
                    }}
                    className={cn(
                      'flex min-h-[68px] items-start gap-3 rounded-[var(--radius-lg)] border p-3.5 text-start transition-all active:scale-[0.985] cursor-pointer',
                      selected
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] ring-1 ring-[var(--brand-accent)]/25'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                        selected
                          ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[1rem] font-bold text-[var(--text-primary)]">
                        {t(`report.types.${id}`)}
                      </span>
                      <span className="mt-0.5 block text-[0.875rem] text-[var(--text-secondary)]">
                        {t(`report.typeDescriptions.${id}`)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {stepError && (
              <p role="alert" className="text-[0.875rem] font-semibold text-[var(--alert-soft-ink)]">
                {stepError}
              </p>
            )}

            <Button variant="primary" size="lg" fullWidth onClick={handleNextFromStep1}>
              <span>{t('common.next')}</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </m.div>
        )}

        {step === 2 && (
          <m.div
            key="step2"
            initial={{ opacity: 0, x: dir === 'rtl' ? -12 : 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir === 'rtl' ? 12 : -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            <div>
              <h2 className="text-[1.125rem] font-bold text-[var(--text-primary)]">
                {t('report.step2Title')}
              </h2>
              <p className="mt-0.5 text-[0.9375rem] text-[var(--text-secondary)]">
                {t('report.step2Subtitle')}
              </p>
            </div>

            {preselectedStreetName && (
              <Card className="border-[var(--primary)]/30 bg-[var(--primary-soft)] p-3 text-[0.875rem] font-semibold text-[var(--primary-soft-ink)]">
                {t('heatmap.preselectedStreetBanner', { name: preselectedStreetName })}
              </Card>
            )}

            <Button
              variant="secondary"
              size="md"
              fullWidth
              disabled={detecting}
              onClick={() => void handleDetectZone()}
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
              <span>{detecting ? t('report.detectingZone') : t('report.useApproxZoneBtn')}</span>
            </Button>

            <LocationConsentPrompt
              open={consentPromptOpen}
              busy={detecting}
              onAllow={() => void handleAllowLocationConsent()}
              onDismiss={() => setConsentPromptOpen(false)}
            />

            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <Input
                value={zoneQuery}
                onChange={(e) => {
                  const nextQuery = e.target.value;
                  setZoneQuery(nextQuery);
                  const top = buildSuggestionsForQuery(nextQuery)[0];
                  if (top) {
                    setMapPreviewCoords({ lat: top.lat, lng: top.lng });
                    setZoneId(top.zoneId);
                    setSelectedAreaType(top.areaType);
                    setSelectedAreaId(top.areaId);
                    if (top.isExact) {
                      setExactCoords({ lat: top.lat, lng: top.lng });
                      setExactLocationLabel(top.label);
                    } else {
                      setExactCoords(null);
                      setExactLocationLabel('');
                    }
                  }
                  setStepError(null);
                }}
                placeholder={t('report.zoneSearchPlaceholder')}
                aria-label={t('report.zoneSearchPlaceholder')}
                className="ps-10"
              />
            </div>

            {placeSuggestions.length > 0 && (
              <div className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-sm">
                {placeSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setZoneQuery(item.label);
                      setZoneId(item.zoneId);
                      setSelectedAreaType(item.areaType);
                      setSelectedAreaId(item.areaId);
                      setMapPreviewCoords({ lat: item.lat, lng: item.lng });
                      if (item.isExact) {
                        setExactCoords({ lat: item.lat, lng: item.lng });
                        setExactLocationLabel(item.label);
                      } else {
                        setExactCoords(null);
                        setExactLocationLabel('');
                      }
                      setStepError(null);
                    }}
                    className="flex min-h-[44px] items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-start text-[0.8125rem] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[0.75rem] text-[var(--text-secondary)]">
                      {item.sublabel}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Dynamic Map Preview (updates live as user types or taps map) */}
            <Suspense fallback={<div className="h-[240px] rounded-[var(--radius-lg)] bg-[var(--bg-subtle)]" />}>
              <ReportLocationMap
                selectedCoords={mapPreviewCoords}
                placeLabel={
                  exactLocationLabel.trim() ||
                  (activeZone ? t(activeZone.name_key) : null)
                }
                onPickCoords={(lat, lng) => {
                  void applyResolvedLocation(lat, lng, {
                    exact: true,
                    // A map tap changes the location visibly; say so instead of
                    // committing silently in the background.
                    toastMode: 'exact',
                  });
                }}
              />
            </Suspense>

            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={detectingExact}
                onClick={() => void handleDetectExactLocation()}
              >
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {exactCoords
                    ? t('report.exactLocationSet')
                    : detectingExact
                      ? t('report.detectingZone')
                      : t('report.useExactLocationBtn')}
                </span>
              </Button>
              {exactCoords && (
                <button
                  type="button"
                  onClick={() => {
                    setExactCoords(null);
                    setExactLocationLabel('');
                    setSelectedAreaType('neighborhood');
                    setSelectedAreaId(zoneId);
                    setMapPreviewCoords(
                      activeZone
                        ? { lat: activeZone.center[0], lng: activeZone.center[1] }
                        : null
                    );
                  }}
                  className="inline-flex min-h-[44px] items-center px-2 text-[0.75rem] font-semibold text-[var(--text-secondary)] underline cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              )}
            </div>

            {/* Last places passed in the last 5 days (replaces static neighborhood cards) */}
            <div className="flex flex-col gap-2">
              <h3 className="text-[0.875rem] font-bold text-[var(--text-primary)]">
                {t('report.recentPlaces5dTitle')}
              </h3>
              {recentPlaces.length === 0 ? (
                <Card className="p-3 text-[0.8125rem] text-[var(--text-secondary)]">
                  {t('report.recentPlaces5dEmpty')}
                </Card>
              ) : (
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('report.recentPlaces5dTitle')}>
                  {recentPlaces.map((place) => {
                    const zone = zones.find((z) => z.id === place.zoneId);
                    if (!zone && !(place.zoneId === GLOBAL_CUSTOM_ZONE_ID && place.label)) return null;
                    const label = place.label || (zone ? t(zone.name_key) : '');
                    const sublabel = zone ? t(zone.city_key) : t('heatmap.worldCity');
                    const selected =
                      zoneId === place.zoneId &&
                      (place.label
                        ? exactLocationLabel === place.label
                        : !exactLocationLabel);
                    return (
                      <button
                        key={`${place.zoneId}-${place.visitedAt}`}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setZoneId(place.zoneId);
                          setSelectedAreaType('neighborhood');
                          setSelectedAreaId(place.zoneId);
                          const lat = place.lat ?? zone?.center[0] ?? 33.586;
                          const lng = place.lng ?? zone?.center[1] ?? -7.632;
                          setMapPreviewCoords({ lat, lng });
                          if (place.label && place.lat != null && place.lng != null) {
                            setExactCoords({ lat: place.lat, lng: place.lng });
                            setExactLocationLabel(place.label);
                          } else {
                            setExactCoords(null);
                            setExactLocationLabel('');
                          }
                          setStepError(null);
                        }}
                        className={cn(
                          'flex min-h-[56px] flex-col items-start justify-center gap-0.5 rounded-[var(--radius-md)] border p-2.5 text-start transition-colors cursor-pointer',
                          selected
                            ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/50'
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-[0.8125rem] font-bold leading-tight">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </span>
                        <span className="text-[0.75rem] opacity-80">{sublabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {stepError && (
              <p role="alert" className="text-[0.875rem] font-semibold text-[var(--alert-soft-ink)]">
                {stepError}
              </p>
            )}

            <div className="flex items-center gap-3">
              <Button variant="outline" size="lg" onClick={() => setStep(1)}>
                {t('common.back')}
              </Button>
              <Button variant="primary" size="lg" fullWidth onClick={handleNextFromStep2}>
                <span>{t('common.next')}</span>
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          </m.div>
        )}

        {step === 3 && (
          <m.form
            key="step3"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, x: dir === 'rtl' ? -12 : 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir === 'rtl' ? 12 : -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
            noValidate
          >
            <div>
              <h2 className="text-[1.125rem] font-bold text-[var(--text-primary)]">
                {t('report.step3Title')}
              </h2>
              <p className="mt-0.5 text-[0.9375rem] text-[var(--text-secondary)]">
                {t('report.step3Subtitle')}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="flex items-center gap-1.5 text-[0.9375rem] font-bold text-[var(--text-primary)]">
                <Clock className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                <span>{t('report.timeLabel')}</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={t('report.timeLabel')}>
                {TIME_BUCKETS.map((bucket) => {
                  const selected = timeBucket === bucket;
                  return (
                    <button
                      key={bucket}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setTimeBucket(bucket);
                        setStepError(null);
                      }}
                      className={cn(
                        'flex min-h-[60px] flex-col items-start justify-center rounded-[var(--radius-md)] border px-3.5 py-2.5 text-start transition-all active:scale-[0.985] cursor-pointer',
                        selected
                          ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent-ink)] ring-1 ring-[var(--brand-accent)]/25'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      )}
                    >
                      <span className="font-bold">{t(`report.times.${bucket}`)}</span>
                      <span dir="ltr" className="font-mono-tabular text-[0.8125rem] opacity-80">
                        {t(`report.timeRanges.${bucket}`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {stepError && (
              <p role="alert" className="text-[0.875rem] font-semibold text-[var(--alert-soft-ink)]">
                {stepError}
              </p>
            )}

            <div className="flex items-center gap-3">
              <Button variant="outline" size="lg" onClick={() => setStep(2)}>
                {t('common.back')}
              </Button>
              <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
                {t('report.submitBtn')}
              </Button>
            </div>
          </m.form>
        )}

        {step === 4 && (
          <m.div
            key="step4"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-4 py-2"
          >
            <Card className="flex flex-col items-center gap-3 border-[var(--success-border)] bg-[var(--success-soft)]/50 py-7 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success-ink)]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <h1 className="text-[1.25rem] font-extrabold text-[var(--text-primary)]">
                {t('report.successTitle')}
              </h1>
              <p className="max-w-[34ch] text-[0.9375rem] leading-relaxed text-[var(--text-secondary)]">
                {t('report.successBody')}
              </p>
              <p className="max-w-[34ch] text-[0.875rem] text-[var(--text-muted)]">
                {t('report.successRetention')}
              </p>
            </Card>

            <div className="flex flex-col gap-2.5">
              <Button variant="primary" size="lg" fullWidth onClick={() => navigate('/')}>
                {t('report.doneBtn')}
              </Button>
              <Button variant="outline" size="lg" fullWidth onClick={resetFlow}>
                {t('report.anotherBtn')}
              </Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <EmergencyBanner />
    </div>
  );
};
