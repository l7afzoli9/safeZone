import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface LocationConsentPromptProps {
  open: boolean;
  busy?: boolean;
  onAllow: () => void;
  onDismiss: () => void;
}

/**
 * Inline consent prompt displayed when a location-assisted control is tapped
 * while session.location_consent is disabled.
 */
export const LocationConsentPrompt: React.FC<LocationConsentPromptProps> = ({
  open,
  busy = false,
  onAllow,
  onDismiss,
}) => {
  const { t } = useI18n();

  if (!open) return null;

  return (
    <Card
      role="region"
      aria-live="polite"
      className="flex flex-col gap-3 border-[var(--primary)]/35 bg-[var(--primary-soft)] p-3.5 text-[var(--primary-soft-ink)]"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h3 className="text-[0.9375rem] font-bold leading-snug">
            {t('common.locationConsentPromptTitle')}
          </h3>
          <p className="text-[0.8125rem] leading-relaxed">
            {t('common.locationConsentPromptDesc')}
          </p>
          <p className="text-[0.75rem] leading-relaxed opacity-85">
            {t('common.locationConsentPurpose')}
          </p>
          <a
            href="/privacy.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center text-[0.75rem] font-semibold underline"
          >
            {t('common.locationConsentPolicyLink')}
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={busy}
          onClick={onAllow}
        >
          {t('common.locationConsentAllowBtn')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={busy}
          onClick={onDismiss}
        >
          {t('common.cancel')}
        </Button>
      </div>
    </Card>
  );
};
