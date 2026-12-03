import React from 'react';
import { AlertCircle, Clock, Eye, ShieldAlert } from 'lucide-react';
import { TheftIcon } from '../ui/TheftIcon';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import type { IncidentReport, IncidentType, Zone } from '../../types';
import { Card } from '../ui/Card';
import { ZoneBadge } from './ZoneBadge';

const typeIcons: Record<IncidentType, React.ComponentType<{ className?: string }>> = {
  theft: TheftIcon,
  harassment: ShieldAlert,
  suspicious_activity: Eye,
  other: AlertCircle,
};

const typeToneClasses: Record<IncidentType, string> = {
  theft: 'bg-[var(--warning-soft)] text-[var(--warning-ink)]',
  harassment: 'bg-[var(--alert-soft)] text-[var(--alert-soft-ink)]',
  suspicious_activity: 'bg-[var(--brand-accent-soft)] text-[var(--brand-accent-ink)]',
  other: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
};

interface ReportCardProps {
  report: IncidentReport;
  zone?: Zone;
  className?: string;
}

export const ReportCard: React.FC<ReportCardProps> = ({
  report,
  zone,
  className,
}) => {
  const { t, formatRelativeTime } = useI18n();
  const Icon = typeIcons[report.incident_type] ?? AlertCircle;
  const iconTone = typeToneClasses[report.incident_type] ?? typeToneClasses.other;

  return (
    <Card
      className={cn(
        'flex flex-col gap-2.5 p-3.5 transition-colors hover:border-[var(--border-strong)]',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full', iconTone)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[0.9375rem] font-bold leading-snug text-[var(--text-primary)]">
            {t(`report.types.${report.incident_type}`)}
          </h3>
          <div className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-1.5 text-[0.75rem] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{t(`report.times.${report.time_bucket}`)}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeTime(report.created_at)}</span>
          </div>
        </div>
      </div>

      {zone && <ZoneBadge zone={zone} />}
    </Card>
  );
};
