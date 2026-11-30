import React, { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Check, ChevronRight, Compass, EyeOff, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConsentToggle } from '../components/domain/ConsentToggle';
import { EmergencyContactsManager } from '../components/domain/EmergencyContactsManager';
import { cn } from '../lib/cn';

const PrivacyPolicySheet = lazy(() =>
  import('../components/domain/PrivacyPolicySheet').then((mod) => ({
    default: mod.PrivacyPolicySheet,
  }))
);

const TOTAL_STEPS = 5; // 3 slides + 1 consent step + 1 emergency contacts step

export const OnboardingPage: React.FC = () => {
  const { t, tRaw, dir } = useI18n();
  const { session, updateSession } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<number>(0);
  const [locationConsent, setLocationConsent] = useState<boolean>(
    session?.location_consent ?? false
  );
  const [policyOpen, setPolicyOpen] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const notList = tRaw<string[]>('onboarding.slide3.notList');

  const handleFinish = async () => {
    setSaving(true);
    try {
      await updateSession({
        onboarding_completed: true,
        location_consent: locationConsent,
        consent_updated_at: new Date().toISOString(),
      });
      navigate('/', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const slideIcons = [MapPin, Compass, EyeOff, ShieldCheck, Users];
  const ActiveIcon = slideIcons[step] ?? ShieldCheck;

  return (
    <div
      className="flex flex-1 flex-col justify-between gap-5 px-4 py-6"
      style={{ background: 'var(--onboarding-gradient)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.875rem] font-semibold text-[var(--text-secondary)]">
          {t('onboarding.stepIndicator', { current: step + 1, total: TOTAL_STEPS })}
        </span>
        {step < 3 && (
          <button
            type="button"
            onClick={() => setStep(3)}
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] px-2.5 text-[0.9375rem] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
          >
            {t('onboarding.skipToConsent')}
          </button>
        )}
      </div>

      {/* Progress dots */}
      <div className="flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
          <span
            key={idx}
            className={cn(
              'h-2 rounded-full transition-all duration-200',
              idx === step
                ? 'w-8 bg-[var(--primary)]'
                : idx < step
                  ? 'w-4 bg-[var(--primary)]/50'
                  : 'w-4 bg-[var(--border-subtle)]'
            )}
          />
        ))}
      </div>

      <div className="flex-1 py-2">
        <AnimatePresence initial={false} mode="wait">
          <m.div
            key={step}
            initial={{ opacity: 0, x: dir === 'rtl' ? -14 : 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir === 'rtl' ? 14 : -14 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex flex-col gap-4"
          >
            {/* Soft geometric brand illustration */}
            <div
              aria-hidden="true"
              className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 shadow-[var(--shadow-card)]"
            >
              <svg viewBox="0 0 320 110" className="h-full w-full max-w-[300px]">
                <circle cx="72" cy="56" r="42" fill="var(--teal-50)" opacity="0.9" />
                <circle cx="246" cy="48" r="34" fill="var(--teal-100)" opacity="0.55" />
                <path
                  d="M24 92 C86 68, 148 98, 296 74"
                  fill="none"
                  stroke="var(--teal-200)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="160" cy="54" r="30" fill="var(--primary)" opacity="0.12" />
              </svg>
              <span className="absolute inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)] text-[var(--primary-ink)] shadow-sm">
                <ActiveIcon className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>

            {step === 0 && (
              <>
                <h1 className="text-[1.5rem] font-extrabold leading-tight text-[var(--text-primary)]">
                  {t('onboarding.slide1.title')}
                </h1>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {t('onboarding.slide1.body')}
                </p>
                <Card className="border-[var(--primary)]/20 bg-[var(--primary-soft)]/70">
                  <p className="text-[0.9375rem] font-semibold text-[var(--primary-soft-ink)]">
                    {t('onboarding.slide1.highlight')}
                  </p>
                </Card>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="text-[1.5rem] font-extrabold leading-tight text-[var(--text-primary)]">
                  {t('onboarding.slide2.title')}
                </h1>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {t('onboarding.slide2.body')}
                </p>
                <Card className="border-[var(--primary)]/20 bg-[var(--primary-soft)]/70">
                  <p className="text-[0.9375rem] font-semibold text-[var(--primary-soft-ink)]">
                    {t('onboarding.slide2.highlight')}
                  </p>
                </Card>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-[1.5rem] font-extrabold leading-tight text-[var(--text-primary)]">
                  {t('onboarding.slide3.title')}
                </h1>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {t('onboarding.slide3.body')}
                </p>
                <Card>
                  <h2 className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
                    {t('onboarding.slide3.notTitle')}
                  </h2>
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {notList.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-[var(--radius-md)] bg-[var(--bg-subtle)]/55 px-3 py-2 text-[0.9375rem] text-[var(--text-primary)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="text-[1.5rem] font-extrabold leading-tight text-[var(--text-primary)]">
                  {t('onboarding.consent.title')}
                </h1>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {t('onboarding.consent.summary')}
                </p>

                <ConsentToggle
                  checked={locationConsent}
                  onCheckedChange={setLocationConsent}
                  label={t('onboarding.consent.toggleLabel')}
                  description={t('onboarding.consent.toggleDesc')}
                />

                {!locationConsent && (
                  <p className="text-[0.875rem] text-[var(--text-muted)]">
                    {t('onboarding.consent.withoutLocationNote')}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setPolicyOpen(true)}
                  className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-[0.9375rem] font-semibold text-[var(--primary)] underline underline-offset-4 cursor-pointer"
                >
                  <span>{t('onboarding.consent.privacyLink')}</span>
                </button>
              </>
            )}

            {step === 4 && (
              <>
                <h1 className="text-[1.5rem] font-extrabold leading-tight text-[var(--text-primary)]">
                  {t('onboarding.contacts.title')}
                </h1>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {t('onboarding.contacts.summary')}
                </p>
                <EmergencyContactsManager compact />
              </>
            )}
          </m.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-3 pt-2">
        {step > 0 && (
          <Button
            variant="outline"
            size="lg"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="shrink-0"
          >
            {t('common.back')}
          </Button>
        )}

        {step < 4 ? (
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => setStep((s) => Math.min(4, s + 1))}
          >
            <span>{t('common.next')}</span>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={saving}
            onClick={() => void handleFinish()}
          >
            {t('onboarding.consent.startBtn')}
          </Button>
        )}
      </div>

      {policyOpen && (
        <Suspense fallback={null}>
          <PrivacyPolicySheet open={policyOpen} onOpenChange={setPolicyOpen} />
        </Suspense>
      )}
    </div>
  );
};
