import React, { useEffect, useState } from 'react';
import { Flag, MapPin } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useI18n } from '../../../i18n';
import { api } from '../../../services/api';
import { cn } from '../../../lib/cn';
import type { StationFlagType, StationRecord } from '../../../types';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { toast } from '../../ui/Toast';
import { getStationDisplayName } from './stationUtils';

interface StationFlagFormProps {
  station: StationRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MAX_NOTE_LEN = 280;

export const StationFlagForm: React.FC<StationFlagFormProps> = ({
  station,
  open,
  onOpenChange,
}) => {
  const { zones } = useApp();
  const { language, t, formatNumber } = useI18n();

  const [flagType, setFlagType] = useState<StationFlagType>(
    station ? 'wrong_info' : 'missing'
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFlagType(station ? 'wrong_info' : 'missing');
      setSelectedZoneId(zones[0]?.id ?? '');
      setNote('');
    }
  }, [open, station, zones]);

  const flagOptions: StationFlagType[] = station
    ? ['wrong_info', 'closed', 'missing']
    : ['missing', 'wrong_info', 'closed'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const zone =
        flagType === 'missing' ? zones.find((z) => z.id === selectedZoneId) : undefined;
      await api.submitStationFlag({
        station_id: flagType === 'missing' ? null : (station?.id ?? null),
        flag_type: flagType,
        city: flagType === 'missing' ? (zone ? t(zone.city_key) : 'Casablanca') : (station?.city ?? null),
        note,
        approx_lat:
          flagType === 'missing' && zone ? Number(zone.center[0].toFixed(2)) : null,
        approx_lng:
          flagType === 'missing' && zone ? Number(zone.center[1].toFixed(2)) : null,
      });
      toast.success(t('stations.flagSuccessToast'));
      onOpenChange(false);
    } catch {
      toast.error(t('stations.flagErrorToast'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('stations.flagFormTitle')}
      description={
        station ? getStationDisplayName(station, language) : t('stations.flagFormSubtitle')
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pb-2">
        <div className="flex flex-col gap-2">
          <span className="text-[0.875rem] font-bold text-[var(--text-primary)]">
            {t('stations.flagTypeLabel')}
          </span>
          <div className="grid grid-cols-1 gap-2">
            {flagOptions.map((opt) => {
              const selected = flagType === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFlagType(opt)}
                  className={cn(
                    'flex min-h-[44px] items-center justify-between rounded-[var(--radius-md)] border px-3.5 py-2 text-start text-[0.9375rem] font-semibold transition-colors cursor-pointer',
                    selected
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  )}
                >
                  <span>{t(`stations.flagTypes.${opt}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {flagType === 'missing' && zones.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="station-flag-area"
              className="flex items-center gap-1.5 text-[0.875rem] font-bold text-[var(--text-primary)]"
            >
              <MapPin className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>{t('stations.flagApproxAreaLabel')}</span>
            </label>
            <select
              id="station-flag-area"
              value={selectedZoneId}
              onChange={(e) => setSelectedZoneId(e.target.value)}
              className="min-h-[46px] rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.9375rem] text-[var(--text-primary)]"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {t(z.name_key)} — {t(z.city_key)}
                </option>
              ))}
            </select>
            <p className="text-[0.75rem] text-[var(--text-muted)]">
              {t('stations.flagApproxAreaHint')}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="station-flag-note"
              className="text-[0.875rem] font-bold text-[var(--text-primary)]"
            >
              {t('stations.flagNoteLabel')} ({t('common.optional')})
            </label>
            <span className="tabular-nums text-[0.75rem] text-[var(--text-muted)]">
              {formatNumber(note.length)} / {formatNumber(MAX_NOTE_LEN)}
            </span>
          </div>
          <textarea
            id="station-flag-note"
            rows={3}
            maxLength={MAX_NOTE_LEN}
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE_LEN))}
            placeholder={t('stations.flagNotePlaceholder')}
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[0.9375rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <Button type="submit" disabled={submitting} className="w-full">
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? t('common.loading') : t('stations.flagSubmitBtn')}</span>
        </Button>
      </form>
    </BottomSheet>
  );
};
