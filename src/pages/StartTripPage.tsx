import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, MessageSquare, Share2, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { toast, notifyUrgentSuccess } from '../components/ui/Toast';
import { EmergencyBanner } from '../components/domain/EmergencyButton';
import { cn } from '../lib/cn';

const DURATIONS = [15, 30, 60, 90] as const;
const MAX_NOTE_LEN = 140;

export const StartTripPage: React.FC = () => {
  const { t, formatNumber } = useI18n();
  const { startTrip } = useApp();
  const navigate = useNavigate();

  const [duration, setDuration] = useState<number>(30);
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const previewUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://amin.ma';
    return `${origin}/t/amin-live`;
  }, []);

  const previewText = useMemo(() => {
    const cleanNote = note.trim();
    return cleanNote
      ? t('startTrip.previewMessageWithNote', {
          minutes: formatNumber(duration),
          note: cleanNote,
          url: previewUrl,
        })
      : t('startTrip.previewMessage', {
          minutes: formatNumber(duration),
          url: previewUrl,
        });
  }, [duration, note, previewUrl, t, formatNumber]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await startTrip({ duration_minutes: duration, note });
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(30);
      }
      notifyUrgentSuccess(t('startTrip.startedToast'));
      navigate('/trip/active', { replace: true });
    } catch {
      toast.error(t('common.errorTitle'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleStart} className="flex flex-col gap-5 px-4 py-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={t('common.back')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <ArrowLeft className="rtl-mirror h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <div>
          <h1 className="text-[1.25rem] font-extrabold text-[var(--text-primary)]">
            {t('startTrip.title')}
          </h1>
          <p className="text-[0.875rem] text-[var(--text-secondary)]">
            {t('startTrip.subtitle')}
          </p>
        </div>
      </div>

      {/* Duration selector */}
      <Card className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
            {t('startTrip.durationTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {DURATIONS.map((mins) => {
            const active = duration === mins;
            return (
              <button
                key={mins}
                type="button"
                aria-pressed={active}
                onClick={() => setDuration(mins)}
                className={cn(
                  'tabular-nums flex min-h-[48px] items-center justify-center rounded-[var(--radius-md)] border px-3 text-[0.9375rem] font-bold transition-colors cursor-pointer',
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)] shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                )}
              >
                {t('startTrip.durationOption', { count: formatNumber(mins) })}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Optional Note */}
      <Card className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="trip-note"
            className="flex items-center gap-2 text-[0.9375rem] font-bold text-[var(--text-primary)]"
          >
            <MessageSquare className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
            <span>
              {t('startTrip.noteLabel')} ({t('common.optional')})
            </span>
          </label>
          <span className="tabular-nums text-[0.75rem] text-[var(--text-muted)]">
            {formatNumber(note.length)} / {formatNumber(MAX_NOTE_LEN)}
          </span>
        </div>
        <textarea
          id="trip-note"
          rows={2}
          maxLength={MAX_NOTE_LEN}
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE_LEN))}
          placeholder={t('startTrip.notePlaceholder')}
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[0.9375rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </Card>

      {/* Live Preview of Share Message */}
      <Card className="flex flex-col gap-2 border-[var(--primary)]/30 bg-[var(--primary-soft)]/50">
        <div className="flex items-center gap-2 text-[0.875rem] font-bold text-[var(--primary-soft-ink)]">
          <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{t('startTrip.previewTitle')}</span>
        </div>
        <p className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-[0.875rem] leading-relaxed text-[var(--text-primary)]">
          <span dir="auto">{previewText}</span>
        </p>
        <p className="text-[0.75rem] text-[var(--text-secondary)]">
          {t('startTrip.privacyNoContactsNote')}
        </p>
      </Card>

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        <span>{submitting ? t('common.loading') : t('startTrip.startBtn')}</span>
      </Button>

      <EmergencyBanner />
    </form>
  );
};
