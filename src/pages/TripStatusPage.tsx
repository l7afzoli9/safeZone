import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Clock, MapPin, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import type { ActiveTrip } from '../types';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { LoadingListSkeleton } from '../components/domain/EmptyState';
import { EmergencyNumbers } from '../components/domain/EmergencyNumbers';

export const TripStatusPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { t, formatRelativeTime, formatTimer } = useI18n();

  const [trip, setTrip] = useState<ActiveTrip | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .getTripByToken(token)
      .then((res) => setTrip(res))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (loading) {
    return (
      <div className="px-4 py-6">
        <LoadingListSkeleton count={2} />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex flex-col gap-5 px-4 py-6">
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ShieldOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h1 className="text-[1.25rem] font-extrabold text-[var(--text-primary)]">
            {t('tripStatus.endedTitle')}
          </h1>
          <p className="max-w-[32ch] text-[0.9375rem] text-[var(--text-secondary)]">
            {t('tripStatus.endedDesc')}
          </p>
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="text-[0.875rem] font-semibold text-[var(--text-secondary)]">
            {t('emergency.bannerReminder')}
          </p>
          <EmergencyNumbers />
        </Card>
      </div>
    );
  }

  const remainingSec = Math.max(
    0,
    Math.floor((new Date(trip.expires_at).getTime() - nowMs) / 1000)
  );

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <Card
        elevated
        className="flex flex-col gap-3 border-transparent text-white"
        style={{ background: 'var(--hero-gradient)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <Badge className="bg-white/20 text-white">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{t(`tripStatus.status.${trip.status}`)}</span>
          </Badge>
          <span dir="ltr" className="tabular-nums text-[1.25rem] font-extrabold">
            <bdi>{formatTimer(remainingSec)}</bdi>
          </span>
        </div>

        <h1 className="text-[1.25rem] font-extrabold">{t('tripStatus.title')}</h1>

        <div className="flex items-center gap-2 text-[0.875rem] text-white/90">
          <Clock className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            {t('tripStatus.lastUpdated', { time: formatRelativeTime(trip.last_update_at) })}
          </span>
        </div>

        {trip.note && (
          <p className="rounded-[var(--radius-md)] bg-white/10 px-3 py-2 text-[0.875rem] text-white/95">
            {trip.note}
          </p>
        )}
      </Card>

      {trip.approx_lat !== null && trip.approx_lng !== null && (
        <Card className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[0.9375rem] font-bold text-[var(--text-primary)]">
            <MapPin className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('tripStatus.approxAreaTitle')}</span>
          </div>
          <p className="text-[0.875rem] text-[var(--text-secondary)]">
            {t('tripStatus.approxAreaDesc')}
          </p>
          <p dir="ltr" className="tabular-nums text-[0.8125rem] font-semibold text-[var(--primary)]">
            <bdi>
              {trip.approx_lat.toFixed(2)}, {trip.approx_lng.toFixed(2)}
            </bdi>
          </p>
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <p className="text-[0.875rem] font-semibold text-[var(--text-secondary)]">
          {t('emergency.bannerReminder')}
        </p>
        <EmergencyNumbers />
      </Card>
    </div>
  );
};
