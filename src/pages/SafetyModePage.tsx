import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  Copy,
  MapPin,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { buildWhatsAppUrl } from '../lib/emergency';
import { getConsentedPositionDetailed, type GeoLookupStatus } from '../services/geo';
import type { SafetyLevel } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmergencyContactsManager } from '../components/domain/EmergencyContactsManager';

interface CapturedFrame {
  id: string;
  camera: 'front' | 'back';
  dataUrl: string;
  capturedAt: string;
}

type CameraStatus =
  | 'idle'
  | 'capturing'
  | 'ready'
  | 'partial'
  | 'denied'
  | 'unsupported'
  | 'failed';

type SingleCaptureResult =
  | { ok: true; dataUrl: string }
  | { ok: false; reason: 'denied' | 'unsupported' | 'failed' };

const CAPTURE_INTERVAL_MS = 90_000; // 1 min 30 s
const HOLD_DURATION_MS = 800;

const LEVEL_STYLES: Record<
  SafetyLevel,
  { dot: string; activePill: string; holdFill: string; cardTone: string }
> = {
  green: {
    dot: 'bg-emerald-500',
    activePill: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50',
    holdFill: 'bg-emerald-500/20',
    cardTone: 'border-emerald-500/60 bg-emerald-500/15',
  },
  yellow: {
    dot: 'bg-amber-400',
    activePill: 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-500/60',
    holdFill: 'bg-amber-500/25',
    cardTone: 'border-amber-500/70 bg-amber-500/15',
  },
  red: {
    dot: 'bg-red-500 motion-safe:animate-pulse',
    activePill: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/60',
    holdFill: 'bg-red-500/25',
    cardTone: 'border-red-500/70 bg-red-500/15',
  },
};

export const SafetyModePage: React.FC = () => {
  const { t, formatNumber } = useI18n();
  const {
    session,
    updateSession,
    safetyLevel,
    setSafetyLevel,
    safetyContacts: contacts,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramLevel = searchParams.get('level');

  const [coords, setCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeoLookupStatus | 'idle' | 'loading'>('idle');
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [missingCameras, setMissingCameras] = useState<Array<'front' | 'back'>>([]);
  const [shareUnsupportedMsg, setShareUnsupportedMsg] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [openedContactIds, setOpenedContactIds] = useState<string[]>([]);
  const [holdingTarget, setHoldingTarget] = useState<SafetyLevel | null>(null);

  const timerRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const captureInFlightRef = useRef(false);
  const redSessionActiveRef = useRef(false);
  const activeStreamsRef = useRef<Set<MediaStream>>(new Set());
  const lastParamLevelRef = useRef<string | null>(null);

  const stopAllStreams = useCallback(() => {
    for (const stream of activeStreamsRef.current) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }
    activeStreamsRef.current.clear();
  }, []);

  const stopCaptureLoop = useCallback(() => {
    redSessionActiveRef.current = false;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopAllStreams();
    captureInFlightRef.current = false;
  }, [stopAllStreams]);

  const cancelHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    setHoldingTarget(null);
  }, []);

  const captureSingleCamera = useCallback(
    async (facingMode: 'user' | 'environment'): Promise<SingleCaptureResult> => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        return { ok: false, reason: 'unsupported' };
      }
      if (!redSessionActiveRef.current) {
        return { ok: false, reason: 'failed' };
      }

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { exact: facingMode } },
          audio: false,
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          return { ok: false, reason: 'denied' };
        }
        // Fallback to ideal constraint if exact camera facingMode is unavailable
        if (name === 'OverconstrainedError' || name === 'NotFoundError') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: facingMode } },
              audio: false,
            });
          } catch (fallbackErr) {
            const fbName = fallbackErr instanceof DOMException ? fallbackErr.name : '';
            if (fbName === 'NotAllowedError' || fbName === 'PermissionDeniedError') {
              return { ok: false, reason: 'denied' };
            }
            return { ok: false, reason: 'failed' };
          }
        } else {
          return { ok: false, reason: 'failed' };
        }
      }

      if (!stream) {
        return { ok: false, reason: 'failed' };
      }

      activeStreamsRef.current.add(stream);

      try {
        if (!redSessionActiveRef.current) {
          return { ok: false, reason: 'failed' };
        }
        const video = document.createElement('video');
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        await video.play();

        await new Promise((r) => setTimeout(r, 250));
        if (!redSessionActiveRef.current) {
          return { ok: false, reason: 'failed' };
        }

        const width = video.videoWidth || 640;
        const height = video.videoHeight || 480;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return { ok: false, reason: 'failed' };
        ctx.drawImage(video, 0, 0, width, height);
        return { ok: true, dataUrl: canvas.toDataURL('image/jpeg', 0.78) };
      } catch {
        return { ok: false, reason: 'failed' };
      } finally {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        activeStreamsRef.current.delete(stream);
      }
    },
    []
  );

  const runDualCameraCapture = useCallback(async () => {
    if (!redSessionActiveRef.current || captureInFlightRef.current) {
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraStatus('unsupported');
      return;
    }

    captureInFlightRef.current = true;
    setCameraStatus('capturing');

    try {
      const nowIso = new Date().toISOString();
      const frontRes = await captureSingleCamera('user');
      if (!redSessionActiveRef.current) return;
      const backRes = await captureSingleCamera('environment');
      if (!redSessionActiveRef.current) return;

      const captured: CapturedFrame[] = [];
      const failedList: Array<'front' | 'back'> = [];

      if (frontRes.ok) {
        captured.push({ id: `front-${nowIso}`, camera: 'front', dataUrl: frontRes.dataUrl, capturedAt: nowIso });
      } else {
        failedList.push('front');
      }

      if (backRes.ok) {
        captured.push({ id: `back-${nowIso}`, camera: 'back', dataUrl: backRes.dataUrl, capturedAt: nowIso });
      } else {
        failedList.push('back');
      }

      setMissingCameras(failedList);

      if (captured.length > 0) {
        setFrames((prev) => [...captured, ...prev].slice(0, 6));
        setCameraStatus(failedList.length > 0 ? 'partial' : 'ready');
      } else if (
        (!frontRes.ok && frontRes.reason === 'denied') ||
        (!backRes.ok && backRes.reason === 'denied')
      ) {
        setCameraStatus('denied');
      } else if (
        (!frontRes.ok && frontRes.reason === 'unsupported') &&
        (!backRes.ok && backRes.reason === 'unsupported')
      ) {
        setCameraStatus('unsupported');
      } else {
        setCameraStatus('failed');
      }
    } finally {
      captureInFlightRef.current = false;
    }
  }, [captureSingleCamera]);

  const lookupLocation = useCallback(async (consentOverride?: boolean) => {
    const hasConsent = consentOverride ?? Boolean(session?.location_consent);
    setGeoStatus('loading');
    const result = await getConsentedPositionDetailed(hasConsent, {
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 0,
    });
    if (result.coords) {
      setCoords({
        lat: result.coords.latitude,
        lng: result.coords.longitude,
        accuracy: result.coords.accuracy,
      });
    } else {
      setCoords(null);
    }
    setGeoStatus(result.status);
  }, [session?.location_consent]);

  const activateLevel = useCallback(
    (next: SafetyLevel) => {
      setSafetyLevel(next);
      setSearchParams(next === 'green' ? {} : { level: next }, { replace: true });
      setOpenedContactIds([]);
      setShareUnsupportedMsg(null);
      setCopiedMsg(false);

      if (next === 'green') {
        stopCaptureLoop();
        setFrames([]);
        setCoords(null);
        setGeoStatus('idle');
        setCameraStatus('idle');
        setMissingCameras([]);
        return;
      }

      void lookupLocation();
    },
    [lookupLocation, setSafetyLevel, setSearchParams, stopCaptureLoop]
  );

  // Sync URL query param (?level=yellow|red) into shared SafetyLevel only when URL param changes
  useEffect(() => {
    if (paramLevel !== lastParamLevelRef.current) {
      lastParamLevelRef.current = paramLevel;
      if ((paramLevel === 'yellow' || paramLevel === 'red') && paramLevel !== safetyLevel) {
        activateLevel(paramLevel);
        return;
      }
    }
    if ((safetyLevel === 'yellow' || safetyLevel === 'red') && geoStatus === 'idle') {
      void lookupLocation();
    }
  }, [paramLevel, safetyLevel, activateLevel, geoStatus, lookupLocation]);

  // Red mode camera capture lifecycle (always cleaned up on reset or unmount)
  useEffect(() => {
    if (safetyLevel !== 'red') {
      stopCaptureLoop();
      return;
    }

    redSessionActiveRef.current = true;
    void runDualCameraCapture();
    timerRef.current = window.setInterval(() => {
      void runDualCameraCapture();
    }, CAPTURE_INTERVAL_MS);

    return () => {
      stopCaptureLoop();
    };
  }, [safetyLevel, runDualCameraCapture, stopCaptureLoop]);

  useEffect(() => () => cancelHold(), [cancelHold]);

  const beginHold = (opt: SafetyLevel) => {
    if (opt === safetyLevel) return;
    if (opt === 'green') {
      activateLevel('green');
      return;
    }
    if (holdTimeoutRef.current !== null && holdingTarget === opt) {
      return;
    }
    cancelHold();
    setHoldingTarget(opt);
    holdTimeoutRef.current = window.setTimeout(() => {
      setHoldingTarget(null);
      holdTimeoutRef.current = null;
      activateLevel(opt);
    }, HOLD_DURATION_MS);
  };

  const handleAllowConsentAndRetryGps = async () => {
    await updateSession({
      location_consent: true,
      consent_updated_at: new Date().toISOString(),
    });
    await lookupLocation(true);
  };

  const locationText = coords
    ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
    : t('safetyStatus.locationUnavailableShort');

  const activeAlertMessage =
    safetyLevel === 'red'
      ? t('safetyStatus.redMessage', { location: locationText })
      : t('safetyStatus.yellowMessage', { location: locationText });

  const handleCopyMessage = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(activeAlertMessage);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      // Clipboard write unavailable
    }
  };

  const handleShareFrames = async () => {
    setShareUnsupportedMsg(null);
    if (frames.length === 0) return;
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      setShareUnsupportedMsg(t('safetyStatus.shareUnavailable'));
      return;
    }

    try {
      const files = await Promise.all(
        frames.slice(0, 2).map(async (f, idx) => {
          const res = await fetch(f.dataUrl);
          const blob = await res.blob();
          return new File([blob], `amin-${f.camera}-${idx + 1}.jpg`, { type: 'image/jpeg' });
        })
      );
      if (typeof navigator.canShare === 'function' && !navigator.canShare({ files })) {
        setShareUnsupportedMsg(t('safetyStatus.shareUnavailable'));
        return;
      }
      await navigator.share({
        title: t('safetyStatus.redTitle'),
        text: activeAlertMessage,
        files,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setShareUnsupportedMsg(t('safetyStatus.shareUnavailable'));
    }
  };

  const style = LEVEL_STYLES[safetyLevel];

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <div>
        <h1 className="text-[1.375rem] font-extrabold text-[var(--text-primary)]">
          {t('safetyStatus.cardTitle')}
        </h1>
        <p className="mt-0.5 text-[0.875rem] text-[var(--text-secondary)]">
          {t(`safetyStatus.levels.${safetyLevel}`)}
        </p>
      </div>

      <Card className={cn('flex flex-col gap-3 p-3.5 transition-colors', style.cardTone)}>
        <div
          role="group"
          aria-label={t('safetyStatus.selectAria')}
          className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-1"
        >
          {(['green', 'yellow', 'red'] as SafetyLevel[]).map((opt) => {
            const active = safetyLevel === opt;
            const holding = holdingTarget === opt;
            const optStyle = LEVEL_STYLES[opt];
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onPointerDown={() => beginHold(opt)}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!e.repeat) {
                      beginHold(opt);
                    }
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    cancelHold();
                  }
                }}
                onBlur={cancelHold}
                className={cn(
                  'relative overflow-hidden inline-flex min-h-[40px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer touch-manipulation',
                  active
                    ? optStyle.activePill
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {holding && (
                  <span
                    aria-hidden="true"
                    className={cn('absolute inset-0 animate-pulse', optStyle.holdFill)}
                  />
                )}
                <span className={cn('relative h-2.5 w-2.5 shrink-0 rounded-full', optStyle.dot)} aria-hidden="true" />
                <span className="relative">{t(`safetyStatus.options.${opt}`)}</span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[0.75rem] text-[var(--text-muted)]">
          {t('safetyStatus.holdToActivateHint')}
        </p>

        {safetyLevel === 'green' && (
          <p className="text-[0.875rem] text-[var(--text-secondary)]">
            {t('safetyStatus.greenDesc')}
          </p>
        )}

        {(safetyLevel === 'yellow' || safetyLevel === 'red') && (
          <div
            className={cn(
              'flex flex-col gap-3 rounded-[var(--radius-md)] border p-3',
              safetyLevel === 'red'
                ? 'border-red-500/50 bg-red-500/10'
                : 'border-amber-500/40 bg-amber-500/10'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-[0.875rem] font-bold text-[var(--text-primary)]">
                <ShieldAlert
                  className={cn(
                    'h-4 w-4 shrink-0',
                    safetyLevel === 'red' ? 'text-red-400' : 'text-amber-400'
                  )}
                  aria-hidden="true"
                />
                <span>
                  {safetyLevel === 'red' ? t('safetyStatus.redDesc') : t('safetyStatus.yellowDesc')}
                </span>
              </div>
            </div>

            {/* GPS status & consent gate */}
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-2.5 text-[0.75rem]">
              {geoStatus === 'loading' && (
                <p className="text-[var(--text-secondary)]">{t('safetyStatus.locationPending')}</p>
              )}
              {geoStatus === 'consent_required' && (
                <div className="flex flex-col gap-2">
                  <p className="font-semibold text-[var(--text-primary)]">
                    {t('safetyStatus.gpsConsentRequired')}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleAllowConsentAndRetryGps()}
                  >
                    {t('common.locationConsentAllowBtn')}
                  </Button>
                </div>
              )}
              {(geoStatus === 'denied' || geoStatus === 'timeout' || geoStatus === 'unavailable') && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">
                    {t(`safetyStatus.gpsErrors.${geoStatus}`)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void lookupLocation()}
                    className="inline-flex shrink-0 items-center gap-1 font-bold text-[var(--primary)] underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>{t('common.retry')}</span>
                  </button>
                </div>
              )}
              {(geoStatus === 'ok' || geoStatus === 'inaccurate') && coords && (
                <div className="flex flex-col gap-1">
                  <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                    <span dir="ltr">
                      {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                    </span>
                  </p>
                  {geoStatus === 'inaccurate' && (
                    <p className="text-[var(--warning-ink)]">
                      {t('safetyStatus.gpsInaccurateWarning', {
                        meters: formatNumber(Math.round(coords.accuracy)),
                      })}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Official police 19 call in Red mode (explicit link, never auto-navigates window.location) */}
            {safetyLevel === 'red' && (
              <div className="flex flex-col gap-1.5">
                <a
                  href="tel:19"
                  className="inline-flex min-h-[46px] w-fit items-center gap-2 rounded-full bg-red-600 px-4.5 text-[0.875rem] font-bold text-white shadow-xs transition-colors hover:bg-red-700"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>{t('safetyStatus.callPoliceBtn')}</span>
                </a>
                <p className="text-[0.75rem] text-[var(--text-secondary)]">
                  {t('safetyStatus.callPoliceDesktopNote')}
                </p>
              </div>
            )}

            {/* Honest WhatsApp draft workflow */}
            <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2.5">
              <p className="text-[0.75rem] font-semibold text-[var(--text-primary)]">
                {t('safetyStatus.whatsappDraftNote')}
              </p>

              {contacts.length === 0 ? (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-2 text-[0.75rem] font-semibold text-[var(--warning-ink)]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('safetyStatus.noContactsAlert')}</span>
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {contacts.map((c) => {
                    const waUrl = buildWhatsAppUrl(c.phone, activeAlertMessage);
                    const wasOpened = openedContactIds.includes(c.id);
                    if (!waUrl) {
                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[0.75rem]"
                        >
                          <span className="font-bold text-[var(--text-primary)]">{c.name}</span>
                          <span className="text-[var(--alert-soft-ink)]">
                            {t('safetyStatus.invalidPhoneError')}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            setOpenedContactIds((prev) =>
                              prev.includes(c.id) ? prev : [...prev, c.id]
                            )
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-[0.8125rem] font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('safetyStatus.openWhatsAppForContact', { name: c.name })}</span>
                        </a>
                        {wasOpened && (
                          <span className="text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                            {t('safetyStatus.whatsappOpenedConfirmHint')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-[var(--text-secondary)]">
                <span>{t('safetyStatus.whatsappUnavailableNote')}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyMessage()}
                  className="inline-flex items-center gap-1 font-bold text-[var(--primary)] underline cursor-pointer"
                >
                  {copiedMsg ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('safetyStatus.copiedBtn')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('safetyStatus.copyMessageBtn')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Red-mode transparent camera capture */}
            {safetyLevel === 'red' && (
              <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-[0.75rem] text-[var(--text-secondary)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {cameraStatus === 'capturing'
                        ? t('safetyStatus.capturingNow')
                        : t('safetyStatus.captureIntervalLabel')}
                    </span>
                  </span>
                  {frames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleShareFrames()}
                      className="inline-flex items-center gap-1 font-bold text-[var(--primary)] underline cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('safetyStatus.sharePhotosCountBtn', { count: frames.length })}
                      </span>
                    </button>
                  )}
                </div>

                <p>{t('safetyStatus.cameraNoAutoSendNote')}</p>

                {cameraStatus === 'denied' && (
                  <p role="alert" className="font-semibold text-[var(--alert-soft-ink)]">
                    {t('safetyStatus.cameraDenied')}
                  </p>
                )}
                {cameraStatus === 'unsupported' && (
                  <p role="alert" className="font-semibold text-[var(--text-secondary)]">
                    {t('safetyStatus.cameraUnsupported')}
                  </p>
                )}
                {cameraStatus === 'failed' && (
                  <p role="alert" className="font-semibold text-[var(--text-secondary)]">
                    {t('safetyStatus.cameraUnavailable')}
                  </p>
                )}
                {cameraStatus === 'partial' && missingCameras.length > 0 && (
                  <p className="text-[var(--text-secondary)]">
                    {t('safetyStatus.cameraPartialWarning', {
                      cameras: missingCameras
                        .map((c) => t(`safetyStatus.cameraSide.${c}`))
                        .join(', '),
                    })}
                  </p>
                )}
                {shareUnsupportedMsg && (
                  <p role="alert" className="font-semibold text-[var(--text-secondary)]">
                    {shareUnsupportedMsg}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
          {t('settings.contactsSection')}
        </h2>
        <EmergencyContactsManager />
      </section>
    </div>
  );
};
