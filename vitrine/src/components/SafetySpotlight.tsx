import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, MessageCircle, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';
import type { SafetyTier } from './PhoneDemo';

interface SafetySpotlightProps {
  t: TranslationContent['safetySpotlight'];
  activeTier: SafetyTier;
  onTierChange: (tier: SafetyTier) => void;
}

const HOLD_MS = 800;

const TIER_STYLES: Record<
  SafetyTier,
  { color: string; bg: string; border: string; Icon: typeof ShieldCheck }
> = {
  green: {
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.36)',
    Icon: ShieldCheck,
  },
  yellow: {
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.14)',
    border: 'rgba(251, 191, 36, 0.38)',
    Icon: AlertTriangle,
  },
  red: {
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.16)',
    border: 'rgba(239, 68, 68, 0.44)',
    Icon: ShieldAlert,
  },
};

export const SafetySpotlight: React.FC<SafetySpotlightProps> = ({
  t,
  activeTier,
  onTierChange,
}) => {
  const [holdingTier, setHoldingTier] = useState<SafetyTier | null>(null);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoldingTier(null);
    setProgress(0);
  }, []);

  const handlePointerDown = useCallback(
    (tier: SafetyTier) => {
      cancelHold();
      setHoldingTier(tier);
      startRef.current = performance.now();

      const step = (now: number) => {
        const pct = Math.min(1, (now - startRef.current) / HOLD_MS);
        setProgress(pct);
        if (pct >= 1) {
          onTierChange(tier);
          setHoldingTier(null);
          setProgress(0);
          rafRef.current = null;
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [cancelHold, onTierChange]
  );

  useEffect(() => () => cancelHold(), [cancelHold]);

  const currentData = t.tiers[activeTier];
  const currentStyle = TIER_STYLES[activeTier];
  const ActiveIcon = currentStyle.Icon;

  return (
    <section
      id="safety"
      className="relative overflow-hidden bg-[#0B0820] py-20 text-[#F2F4FF] sm:py-28"
    >
      {/* Subtle CSS micro-halftone dot texture fading from bottom-start corner */}
      <div aria-hidden="true" className="hero-halftone pointer-events-none absolute inset-0 opacity-75" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-[#F2F4FF] sm:text-5xl">
            {t.headline}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A8AED1] sm:text-lg">
            {t.lead}
          </p>
        </div>

        {/* Interactive Tier Switcher + Live Preview Panel */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Tier Buttons */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <p className="font-mono-tabular text-xs font-semibold text-[#A8AED1]">
              {holdingTier ? t.holdingLabel : t.holdInstruction}
            </p>

            <div className="flex flex-col gap-3" role="group" aria-label={t.holdInstruction}>
              {(['green', 'yellow', 'red'] as SafetyTier[]).map((tier) => {
                const isSelected = activeTier === tier;
                const isHolding = holdingTier === tier;
                const style = TIER_STYLES[tier];
                const Icon = style.Icon;
                const tierInfo = t.tiers[tier];

                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => onTierChange(tier)}
                    onPointerDown={() => handlePointerDown(tier)}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onPointerCancel={cancelHold}
                    aria-pressed={isSelected}
                    className="relative flex min-h-[68px] cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-[18px] border px-5 py-4 text-start transition-transform duration-150 ease-out active:scale-[0.98] select-none"
                    style={{
                      backgroundColor: isSelected ? style.bg : '#141033',
                      borderColor: isSelected ? style.border : 'rgba(180, 174, 255, 0.15)',
                    }}
                  >
                    {isHolding && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 start-0 opacity-20"
                        style={{
                          width: `${Math.round(progress * 100)}%`,
                          backgroundColor: style.color,
                        }}
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3.5">
                      <span
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-[#F2F4FF]">
                          {tierInfo.label}
                        </p>
                        <p className="text-xs font-medium text-[#A8AED1]">{tierInfo.status}</p>
                      </div>
                    </div>
                    <span
                      className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: isSelected ? style.color : 'rgba(180, 174, 255, 0.25)',
                      }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Dynamic Preview Panel */}
          <div className="lg:col-span-7">
            <div
              className="flex h-full flex-col justify-between rounded-[24px] border p-6 sm:p-8"
              style={{
                backgroundColor: '#141033',
                borderColor: currentStyle.border,
              }}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold"
                    style={{
                      backgroundColor: currentStyle.bg,
                      borderColor: currentStyle.border,
                      color: currentStyle.color,
                    }}
                  >
                    <ActiveIcon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>{currentData.status}</span>
                  </span>

                  <span className="font-mono-tabular text-xs font-semibold text-[#A8AED1]">
                    0.8 s HOLD
                  </span>
                </div>

                <h3 className="font-display mt-5 text-2xl font-bold text-[#F2F4FF]">
                  {currentData.label}
                </h3>
                <p className="mt-2.5 text-base leading-relaxed text-[#C7CCE6]">
                  {currentData.summary}
                </p>

                <ul className="mt-6 flex flex-col gap-3">
                  {currentData.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-sm text-[#D8DCF2]">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: currentStyle.color }}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tier-specific Live Action Preview */}
              <div className="mt-8 border-t border-white/10 pt-5">
                {activeTier === 'green' && (
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#A8AED1]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-2 text-[#34D399]">
                      <PhoneCall className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>19 / 177</span>
                    </span>
                  </div>
                )}

                {activeTier === 'yellow' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FBBF24] px-4 py-2 text-xs font-bold text-[#0B0820]">
                      <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span>WhatsApp</span>
                    </span>
                  </div>
                )}

                {activeTier === 'red' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href="tel:19"
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#EF4444] px-5 py-2.5 text-sm font-bold text-white transition-transform duration-150 active:scale-[0.97]"
                    >
                      <PhoneCall className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span className="font-mono-tabular">19</span>
                    </a>
                    <span className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-semibold text-[#F2F4FF]">
                      <Camera className="h-4 w-4 text-[#EF4444]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Local-only capture</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
