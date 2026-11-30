import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  MapPin,
  MessageCircle,
  PhoneCall,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';
import { storage } from '../services/storage';
import type { SafetyContact, SafetyLevel } from '../types';
import { Card } from '../components/ui/Card';
import { EmergencyContactsManager } from '../components/domain/EmergencyContactsManager';

interface CapturedFrame {
  id: string;
  camera: 'front' | 'back';
  dataUrl: string;
  capturedAt: string;
}

const CAPTURE_INTERVAL_MS = 90_000; // 1 min 30 s
const HOLD_DURATION_MS = 800;

function formatWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

async function getCurrentCoordsOnce(): Promise<{ lat: number; lng: number } | null> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 10_000 }
    );
  });
}

async function captureCameraFrame(
  facingMode: 'user' | 'environment'
): Promise<string | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return null;
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode } },
      audio: false,
    });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();

    await new Promise((r) => setTimeout(r, 250));
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return null;
  } finally {
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }
  }
}

const LEVEL_STYLES: Record<
  SafetyLevel,
  { dot: string; activePill: string; holdFill: string; border: string }
> = {
  green: {
    dot: 'bg-emerald-500',
    activePill: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    holdFill: 'bg-emerald-500/20',
    border: 'border-[var(--border-subtle)]',
  },
  yellow: {
    dot: 'bg-amber-400',
    activePill: 'bg-amber-500/15 text-amber-300 border-amber-500/50',
    holdFill: 'bg-amber-500/25',
    border: 'border-amber-500/60',
  },
  red: {
    dot: 'bg-red-500 motion-safe:animate-pulse',
    activePill: 'bg-red-500/20 text-red-400 border-red-500/60',
    holdFill: 'bg-red-500/25',
    border: 'border-red-500/70',
  },
};

export const SafetyModePage: React.FC = () => {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramLevel = searchParams.get('level');
  const initialLevel: SafetyLevel =
    paramLevel === 'yellow' || paramLevel === 'red' ? paramLevel : 'green';

  const [level, setLevel] = useState<SafetyLevel>(initialLevel);
  const [contacts] = useState<SafetyContact[]>(() => storage.getSafetyContacts());
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [holdingTarget, setHoldingTarget] = useState<SafetyLevel | null>(null);
  const timerRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const didAutoTriggerRef = useRef(false);

  const stopCaptureLoop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancelHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    setHoldingTarget(null);
  }, []);

  const runDualCameraCapture = useCallback(async () => {
    setCapturing(true);
    setCameraError(false);
    const nowIso = new Date().toISOString();
    const front = await captureCameraFrame('user');
    const back = await captureCameraFrame('environment');
    const next: CapturedFrame[] = [];
    if (front) {
      next.push({ id: `front-${nowIso}`, camera: 'front', dataUrl: front, capturedAt: nowIso });
    }
    if (back) {
      next.push({ id: `back-${nowIso}`, camera: 'back', dataUrl: back, capturedAt: nowIso });
    }
    if (next.length === 0) {
      setCameraError(true);
    } else {
      setFrames((prev) => [...next, ...prev].slice(0, 6));
    }
    setCapturing(false);
  }, []);

  const activateLevel = useCallback(
    async (next: SafetyLevel) => {
      setLevel(next);
      setSearchParams(next === 'green' ? {} : { level: next }, { replace: true });

      if (next === 'green') {
        stopCaptureLoop();
        setFrames([]);
        setCameraError(false);
        return;
      }

      const pos = await getCurrentCoordsOnce();
      if (pos) setCoords(pos);

      const locText = pos
        ? `https://maps.google.com/?q=${pos.lat.toFixed(5)},${pos.lng.toFixed(5)}`
        : t('safetyStatus.locationPending');

      if (next === 'yellow') {
        if (contacts.length > 0) {
          const msg = t('safetyStatus.yellowMessage', { location: locText });
          window.open(formatWhatsAppUrl(contacts[0].phone, msg), '_blank', 'noopener,noreferrer');
        }
        return;
      }

      if (contacts.length > 0) {
        const msg = t('safetyStatus.redMessage', { location: locText });
        window.open(formatWhatsAppUrl(contacts[0].phone, msg), '_blank', 'noopener,noreferrer');
      }
      window.location.href = 'tel:19';
    },
    [contacts, setSearchParams, stopCaptureLoop, t]
  );

  // If navigated here from Home with ?level=yellow or ?level=red, run once automatically
  useEffect(() => {
    if (didAutoTriggerRef.current) return;
    if (initialLevel === 'yellow' || initialLevel === 'red') {
      didAutoTriggerRef.current = true;
      void activateLevel(initialLevel);
    }
  }, [initialLevel, activateLevel]);

  useEffect(() => {
    if (level !== 'red') {
      stopCaptureLoop();
      return;
    }

    void runDualCameraCapture();
    timerRef.current = window.setInterval(() => {
      void runDualCameraCapture();
    }, CAPTURE_INTERVAL_MS);

    return () => {
      stopCaptureLoop();
    };
  }, [level, runDualCameraCapture, stopCaptureLoop]);

  useEffect(() => () => cancelHold(), [cancelHold]);

  const handlePointerDown = (opt: SafetyLevel) => {
    if (opt === level) return;
    if (opt === 'green') {
      void activateLevel('green');
      return;
    }
    cancelHold();
    setHoldingTarget(opt);
    holdTimeoutRef.current = window.setTimeout(() => {
      setHoldingTarget(null);
      holdTimeoutRef.current = null;
      void activateLevel(opt);
    }, HOLD_DURATION_MS);
  };

  const handleShareFrames = async () => {
    if (frames.length === 0 || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      const files = await Promise.all(
        frames.slice(0, 2).map(async (f, idx) => {
          const res = await fetch(f.dataUrl);
          const blob = await res.blob();
          return new File([blob], `amin-${f.camera}-${idx + 1}.jpg`, { type: 'image/jpeg' });
        })
      );
      await navigator.share({
        title: t('safetyStatus.redTitle'),
        text: t('safetyStatus.redMessage', {
          location: coords
            ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
            : t('safetyStatus.locationPending'),
        }),
        files,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const style = LEVEL_STYLES[level];
  const locationLink = coords
    ? `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
    : t('safetyStatus.locationPending');

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <div>
        <h1 className="text-[1.375rem] font-extrabold text-[var(--text-primary)]">
          {t('safetyStatus.cardTitle')}
        </h1>
        <p className="mt-0.5 text-[0.875rem] text-[var(--text-secondary)]">
          {t(`safetyStatus.levels.${level}`)}
        </p>
      </div>

      <Card className={cn('flex flex-col gap-3 p-3.5 transition-colors', style.border)}>
        <div
          role="group"
          aria-label={t('safetyStatus.selectAria')}
          className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          {(['green', 'yellow', 'red'] as SafetyLevel[]).map((opt) => {
            const active = level === opt;
            const holding = holdingTarget === opt;
            const optStyle = LEVEL_STYLES[opt];
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onPointerDown={() => handlePointerDown(opt)}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void activateLevel(opt);
                  }
                }}
                className={cn(
                  'relative overflow-hidden inline-flex min-h-[40px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer',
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

        {level === 'green' && (
          <p className="text-[0.875rem] text-[var(--text-secondary)]">
            {t('safetyStatus.greenDesc')}
          </p>
        )}

        {level === 'yellow' && (
          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-amber-500/40 bg-amber-500/10 p-3">
            <p className="text-[0.875rem] font-semibold text-[var(--text-primary)]">
              {t('safetyStatus.yellowDesc')}
            </p>
            {coords && (
              <p className="flex items-center gap-1.5 text-[0.75rem] text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                <span dir="ltr">
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </span>
              </p>
            )}
            {contacts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {contacts.map((c) => (
                  <a
                    key={c.id}
                    href={formatWhatsAppUrl(
                      c.phone,
                      t('safetyStatus.yellowMessage', { location: locationLink })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-[0.75rem] font-bold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{c.name}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {level === 'red' && (
          <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-red-500/50 bg-red-500/10 p-3">
            <div className="flex items-center gap-2 text-[0.875rem] font-bold text-red-400">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('safetyStatus.redDesc')}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="tel:19"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[0.8125rem] font-bold text-white"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>{t('safetyStatus.callPoliceBtn')}</span>
              </a>
              {contacts.map((c) => (
                <a
                  key={c.id}
                  href={formatWhatsAppUrl(
                    c.phone,
                    t('safetyStatus.redMessage', { location: locationLink })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-[0.75rem] font-bold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{c.name}</span>
                </a>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-[0.75rem] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {capturing
                    ? t('safetyStatus.capturingNow')
                    : t('safetyStatus.captureIntervalLabel')}
                </span>
              </span>
              {frames.length > 0 && typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={() => void handleShareFrames()}
                  className="inline-flex items-center gap-1 font-bold text-[var(--primary)] underline cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('safetyStatus.sharePhotosBtn')}</span>
                </button>
              )}
            </div>

            {cameraError && (
              <p className="text-[0.75rem] text-[var(--text-secondary)]">
                {t('safetyStatus.cameraUnavailable')}
              </p>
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
