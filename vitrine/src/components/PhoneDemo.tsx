import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PhoneCall, ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';
import { AminLogo } from './AminLogo';

export type SafetyTier = 'green' | 'yellow' | 'red';

interface PhoneDemoProps {
  t: TranslationContent['phone'];
  activeTier: SafetyTier;
  onTierChange: (tier: SafetyTier) => void;
}

const HOLD_MS = 800;

export const PhoneDemo: React.FC<PhoneDemoProps> = ({ t, activeTier, onTierChange }) => {
  const [holdingTier, setHoldingTier] = useState<SafetyTier | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoldingTier(null);
    setHoldProgress(0);
  }, []);

  const startHold = useCallback(
    (tier: SafetyTier) => {
      if (tier === activeTier) return;
      cancelHold();
      setHoldingTier(tier);
      startRef.current = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startRef.current;
        const pct = Math.min(1, elapsed / HOLD_MS);
        setHoldProgress(pct);
        if (pct >= 1) {
          onTierChange(tier);
          setHoldingTier(null);
          setHoldProgress(0);
          rafRef.current = null;
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [activeTier, cancelHold, onTierChange]
  );

  useEffect(() => () => cancelHold(), [cancelHold]);

  const tierMeta: Record<
    SafetyTier,
    { label: string; msg: string; bg: string; fg: string; border: string; Icon: typeof ShieldCheck }
  > = {
    green: {
      label: t.tierGreen,
      msg: t.tierGreenMsg,
      bg: 'var(--safe-bg)',
      fg: 'var(--safe-fg)',
      border: 'var(--safe-border)',
      Icon: ShieldCheck,
    },
    yellow: {
      label: t.tierYellow,
      msg: t.tierYellowMsg,
      bg: 'var(--warn-bg)',
      fg: 'var(--warn-fg)',
      border: 'var(--warn-border)',
      Icon: AlertTriangle,
    },
    red: {
      label: t.tierRed,
      msg: t.tierRedMsg,
      bg: 'var(--danger-bg)',
      fg: 'var(--danger-fg)',
      border: 'var(--danger-border)',
      Icon: ShieldAlert,
    },
  };

  const ActiveIcon = tierMeta[activeTier].Icon;

  return (
    <div className="relative mx-auto w-full max-w-[356px]">
      {/* Subtle ambient indigo-violet glow behind the phone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[48px] opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(91, 76, 245, 0.34), rgba(35, 26, 122, 0.14) 55%, transparent 78%)',
        }}
      />

      {/* Device Shell */}
      <div
        className="relative overflow-hidden rounded-[36px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5"
        style={{ boxShadow: 'var(--phone-shadow)' }}
      >
        {/* Top Notch / Speaker */}
        <div className="mb-3 flex items-center justify-between px-2 pt-0.5">
          <span className="font-mono-tabular text-[11px] font-semibold text-[var(--text-secondary)]">
            21:14
          </span>
          <div className="h-4 w-20 rounded-full bg-[var(--text-primary)]/12" aria-hidden="true" />
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--safe-fg)]" />
            <span className="font-mono-tabular text-[11px] font-semibold text-[var(--text-secondary)]">
              PWA
            </span>
          </div>
        </div>

        {/* Phone Screen Content (Accueil) */}
        <div className="flex flex-col gap-3">
          {/* App Mini Header */}
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2">
              <AminLogo size={26} />
              <span className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
                AMIN
              </span>
            </div>
            <span className="text-xs font-medium text-[var(--text-secondary)]">{t.greeting}</span>
          </div>

          {/* Signature Midnight-Indigo Hero Card */}
          <div
            className="relative overflow-hidden rounded-[22px] p-4 text-white"
            style={{ background: 'var(--hero-gradient)' }}
          >
            <div aria-hidden="true" className="hero-halftone pointer-events-none absolute inset-0" />
            <AminLogo
              variant="prism"
              size={96}
              className="pointer-events-none absolute -top-2 end-0 opacity-30 rtl-mirror"
            />
            <div className="relative z-10 flex flex-col gap-2.5">
              <div>
                <p className="font-display text-[17px] font-bold leading-tight tracking-tight text-white">
                  {t.heroTitle}
                </p>
                <p className="mt-0.5 text-xs text-[#C8CEEE]">{t.heroSub}</p>
              </div>
              <a
                href="#features"
                className="inline-flex min-h-[36px] w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#191252] transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                <span>{t.heroCta}</span>
                <ArrowUpRight className="h-3.5 w-3.5 rtl-mirror" strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Interactive 0.8s Press-and-Hold Safety Bar */}
          <div className="rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <ActiveIcon
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: tierMeta[activeTier].fg }}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{holdingTier ? t.holding : t.holdPrompt}</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t.holdPrompt}>
              {(['green', 'yellow', 'red'] as SafetyTier[]).map((tier) => {
                const isActive = activeTier === tier;
                const isHolding = holdingTier === tier;
                const meta = tierMeta[tier];
                return (
                  <button
                    key={tier}
                    type="button"
                    onPointerDown={() => startHold(tier)}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onPointerCancel={cancelHold}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTierChange(tier);
                      }
                    }}
                    aria-pressed={isActive}
                    className="relative min-h-[44px] cursor-pointer overflow-hidden rounded-[12px] border px-2 py-1.5 text-xs font-bold transition-transform duration-150 ease-out active:scale-[0.97] select-none"
                    style={{
                      backgroundColor: isActive ? meta.bg : 'var(--bg-subtle)',
                      borderColor: isActive ? meta.border : 'var(--border-subtle)',
                      color: isActive ? meta.fg : 'var(--text-secondary)',
                    }}
                  >
                    {isHolding && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 start-0 opacity-25"
                        style={{
                          width: `${Math.round(holdProgress * 100)}%`,
                          backgroundColor: meta.fg,
                        }}
                      />
                    )}
                    <span className="relative z-10">{meta.label}</span>
                  </button>
                );
              })}
            </div>

            <p
              className="mt-2 rounded-[10px] px-2.5 py-1.5 text-[11px] font-medium"
              style={{
                backgroundColor: tierMeta[activeTier].bg,
                color: tierMeta[activeTier].fg,
              }}
            >
              {tierMeta[activeTier].msg}
            </p>
          </div>

          {/* Emergency 19 & 177 Pills */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href="tel:19"
              className="flex min-h-[44px] items-center justify-between rounded-[14px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-bold text-[var(--danger-fg)] transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              <span className="inline-flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>{t.policeLabel}</span>
              </span>
              <span className="font-mono-tabular text-sm font-bold">19</span>
            </a>
            <a
              href="tel:177"
              className="flex min-h-[44px] items-center justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              <span className="inline-flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5 text-[var(--brand-accent)]" strokeWidth={2} aria-hidden="true" />
                <span>{t.gendarmerieLabel}</span>
              </span>
              <span className="font-mono-tabular text-sm font-bold text-[var(--brand-primary)]">177</span>
            </a>
          </div>

          {/* Recent Reports Casablanca */}
          <div className="rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t.recentTitle}
            </p>
            <div className="flex flex-col gap-1.5">
              {t.recentItems.map((item) => (
                <div
                  key={`${item.zone}-${item.type}`}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--bg-subtle)] px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {item.zone} · <span className="font-normal text-[var(--text-secondary)]">{item.type}</span>
                    </p>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-[11px] font-medium text-[var(--text-muted)]">
                    {item.ago}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
