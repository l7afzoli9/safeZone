import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { storage } from '../../services/storage';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'amin_install_dismissed';

export const InstallHintCard: React.FC = () => {
  const { t } = useI18n();
  const [eligible] = useState(() => storage.isInstallHintEligible());
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!eligible || dismissed || !deferredPrompt) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'dismissed' || outcome === 'accepted') {
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore quota errors
    }
  };

  return (
    <Card className="flex items-start justify-between gap-3 border-[var(--primary)]/40 border-s-2 border-s-[var(--primary)] bg-[var(--primary-soft)] p-3.5">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-ink)]">
          <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
            {t('pwa.installTitle')}
          </p>
          <p className="mt-0.5 text-[0.8125rem] text-[var(--text-secondary)]">
            {t('pwa.installDesc')}
          </p>
          <Button size="sm" className="mt-2.5" onClick={() => void handleInstall()}>
            {t('pwa.installBtn')}
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t('common.close')}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </Card>
  );
};
