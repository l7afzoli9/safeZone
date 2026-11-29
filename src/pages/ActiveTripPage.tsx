import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Pause,
  Play,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { toast, notifyUrgentSuccess } from '../components/ui/Toast';
import { EmergencyNumbers } from '../components/domain/EmergencyNumbers';

const HOLD_DURATION_MS = 1200;

async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below for restricted WebViews / expired activation
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const ActiveTripPage: React.FC = () => {
  const { t, formatTimer, formatNumber } = useI18n();
  const { activeTrip, pauseTrip, resumeTrip, triggerTripAlert, endTrip } = useApp();
  const navigate = useNavigate();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdingAlert, setHoldingAlert] = useState(false);
  const [alertConfirmOpen, setAlertConfirmOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  const shareUrl = useMemo(() => {
    if (!activeTrip || typeof window === 'undefined') return '';
    return `${window.location.origin}/t/${activeTrip.share_token}`;
  }, [activeTrip]);

  if (!activeTrip) {
    return (
      <div className="flex flex-col gap-4 px-4 py-8 text-center">
        <Card className="flex flex-col items-center gap-3 py-8">
          <ShieldCheck className="h-8 w-8 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
          <h1 className="text-[1.25rem] font-extrabold text-[var(--text-primary)]">
            {t('activeTrip.noActiveTitle')}
          </h1>
          <p className="max-w-[30ch] text-[0.9375rem] text-[var(--text-secondary)]">
            {t('activeTrip.noActiveDesc')}
          </p>
          <Button size="lg" onClick={() => navigate('/trip/new')}>
            {t('home.shareTripCta')}
          </Button>
        </Card>
      </div>
    );
  }

  const totalSec = Math.max(60, activeTrip.duration_minutes * 60);
  const remainingSec = Math.max(
    0,
    Math.floor((new Date(activeTrip.expires_at).getTime() - nowMs) / 1000)
  );
  const ratio = Math.max(0, Math.min(1, remainingSec / totalSec));
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const dashOffset = ringCircumference * (1 - ratio);

  const copyOrShowManualFallback = async (
    text: string,
    successKey: string,
    urgent = false
  ) => {
    const copied = await copyTextSafely(text);
    if (copied) {
      setManualCopyText(null);
      if (urgent) {
        notifyUrgentSuccess(t(successKey));
      } else {
        toast.success(t(successKey));
      }
    } else {
      setManualCopyText(text);
    }
  };

  const shareTrip = async () => {
    const text = t('activeTrip.shareMessage', {
      minutes: formatNumber(Math.ceil(remainingSec / 60)),
      url: shareUrl,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t('app.name'),
          text,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // Respect deliberate user cancel without overwriting clipboard or showing an error
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await copyOrShowManualFallback(text, 'activeTrip.linkCopiedToast');
  };

  const shareAlert = async () => {
    // Trigger alert state synchronously in background so iOS Safari keeps user activation for navigator.share()
    void triggerTripAlert();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([40, 60, 40]);
    }
    const text = t('activeTrip.alertMessage', { url: shareUrl });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t('activeTrip.alertShareTitle'),
          text,
          url: shareUrl,
        });
        setAlertConfirmOpen(false);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setAlertConfirmOpen(false);
          return;
        }
      }
    }
    await copyOrShowManualFallback(text, 'activeTrip.alertCopiedToast', true);
    setAlertConfirmOpen(false);
  };

  const cancelHold = () => {
    setHoldingAlert(false);
    setHoldProgress(0);
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const completeHold = () => {
    cancelHold();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(25);
    }
    setAlertConfirmOpen(true);
  };

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelHold();
    setHoldingAlert(true);
    holdStartRef.current = performance.now();

    holdTimerRef.current = window.setTimeout(completeHold, HOLD_DURATION_MS);

    const step = () => {
      const elapsed = performance.now() - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        completeHold();
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  };

  const handleEndTrip = async () => {
    await endTrip();
    setEndConfirmOpen(false);
    toast.success(t('activeTrip.endedToast'));
    navigate('/', { replace: true });
  };

  const isPaused = activeTrip.status === 'paused';

  const hasWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const copyDirectTrip = async () => {
    const text = t('activeTrip.shareMessage', {
      minutes: formatNumber(Math.ceil(remainingSec / 60)),
      url: shareUrl,
    });
    await copyOrShowManualFallback(text, 'activeTrip.linkCopiedToast');
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      {/* Calm Status Hero with Circular Countdown Ring */}
      <Card
        elevated
        className="flex flex-col items-center gap-4 border-transparent text-white"
        style={{ background: 'var(--hero-gradient)' }}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[0.8125rem] font-semibold">
            <span className="relative flex h-2.5 w-2.5">
              {!isPaused && (
                <span className="motion-reduce:hidden absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8EE0E8] opacity-75" />
              )}
              <span
                className={
                  isPaused
                    ? 'relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-300'
                    : 'relative inline-flex h-2.5 w-2.5 rounded-full bg-[#8EE0E8]'
                }
              />
            </span>
            <span>
              {isPaused ? t('activeTrip.statusPaused') : t('activeTrip.sharingOnBadge')}
            </span>
          </div>

          <Link
            to={`/t/${activeTrip.share_token}`}
            className="text-[0.8125rem] font-semibold text-white/90 underline"
          >
            {t('activeTrip.previewStatusLink')}
          </Link>
        </div>

        {/* SVG Circular Countdown Ring */}
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 128 128"
            aria-hidden="true"
          >
            <circle
              cx="64"
              cy="64"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="8"
            />
            <circle
              cx="64"
              cy="64"
              r={ringRadius}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span
              dir="ltr"
              className="tabular-nums text-[1.75rem] font-extrabold tracking-tight"
            >
              <bdi>{formatTimer(remainingSec)}</bdi>
            </span>
            <span className="text-[0.75rem] text-white/85">
              {t('activeTrip.remainingLabel')}
            </span>
          </div>
        </div>

        <h1 className="text-[1.125rem] font-bold">{t('activeTrip.title')}</h1>

        {activeTrip.note && (
          <p className="rounded-[var(--radius-md)] bg-white/10 px-3 py-1.5 text-center text-[0.875rem] text-white/95">
            {activeTrip.note}
          </p>
        )}

        <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            size="lg"
            onClick={() => void shareTrip()}
            className="bg-white text-[#0E5A63] hover:bg-white/90"
          >
            {hasWebShare ? (
              <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>
              {hasWebShare ? t('activeTrip.shareBtn') : t('activeTrip.copyBtn')}
            </span>
          </Button>

          <Button
            size="lg"
            onClick={() => void (isPaused ? resumeTrip() : pauseTrip())}
            className="border border-white/30 bg-white/15 text-white hover:bg-white/20"
          >
            {isPaused ? (
              <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{isPaused ? t('activeTrip.resumeBtn') : t('activeTrip.pauseBtn')}</span>
          </Button>
        </div>

        {hasWebShare && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => void copyDirectTrip()}
            className="w-full text-white/95 hover:bg-white/10 hover:text-white"
          >
            <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('activeTrip.copyBtn')}</span>
          </Button>
        )}

        {manualCopyText && (
          <div className="w-full rounded-[var(--radius-md)] bg-black/20 p-2.5">
            <input
              type="text"
              readOnly
              dir="auto"
              aria-label={t('activeTrip.copyBtn')}
              value={manualCopyText}
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
              className="w-full rounded-[var(--radius-sm)] border border-white/25 bg-[var(--bg-surface)] px-3 py-2 text-[0.875rem] text-[var(--text-primary)]"
            />
          </div>
        )}
      </Card>

      {/* Press-and-Hold (~1.2s) Share Alert Now with Progress Ring */}
      <Card className="flex flex-col gap-3 border-[var(--alert-border)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
            {t('activeTrip.alertSectionTitle')}
          </h2>
          <Badge tone="neutral">{t('activeTrip.holdHint')}</Badge>
        </div>

        <button
          type="button"
          data-testid="press-hold-alert"
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !holdingAlert) {
              e.preventDefault();
              setAlertConfirmOpen(true);
            }
          }}
          className="relative flex min-h-[54px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-[var(--radius-md)] bg-[var(--alert)] px-4 py-3 font-bold text-[var(--alert-ink)] shadow-xs transition-colors hover:bg-[var(--alert-hover)] cursor-pointer select-none touch-none"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 start-0 bg-white/25 transition-none"
            style={{ width: `${Math.round(holdProgress * 100)}%` }}
          />
          <ShieldAlert className="relative h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          <span className="relative">{t('activeTrip.shareAlertBtn')}</span>
        </button>

        <p className="text-[0.8125rem] text-[var(--text-secondary)]">
          {t('activeTrip.alertSubtext')}
        </p>
      </Card>

      {/* Clear Secondary End Trip Action */}
      <Button
        variant="outline"
        size="lg"
        fullWidth
        onClick={() => setEndConfirmOpen(true)}
      >
        <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
        <span>{t('activeTrip.endTripBtn')}</span>
      </Button>

      {/* Alert Confirmation Sheet */}
      <BottomSheet
        open={alertConfirmOpen}
        onOpenChange={setAlertConfirmOpen}
        title={t('activeTrip.alertConfirmTitle')}
        description={t('activeTrip.alertConfirmDesc')}
      >
        <div className="flex flex-col gap-4 pb-2">
          <EmergencyNumbers compact />
          <Button variant="alert" size="lg" fullWidth onClick={() => void shareAlert()}>
            <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('activeTrip.confirmAlertShareBtn')}</span>
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setAlertConfirmOpen(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </BottomSheet>

      {/* End Trip Confirmation Sheet */}
      <BottomSheet
        open={endConfirmOpen}
        onOpenChange={setEndConfirmOpen}
        title={t('activeTrip.endConfirmTitle')}
        description={t('activeTrip.endConfirmDesc')}
      >
        <div className="flex flex-col gap-3 pb-2">
          <Button size="lg" fullWidth onClick={() => void handleEndTrip()}>
            {t('activeTrip.confirmEndBtn')}
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setEndConfirmOpen(false)}>
            {t('common.cancel')}
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
};
