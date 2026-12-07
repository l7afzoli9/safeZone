import React, { useState } from 'react';
import { ArrowUpRight, Layers, MapPin, Navigation, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';

interface FeatureBentoProps {
  t: TranslationContent['bento'];
}

const SLOT_INTENSITY = [
  [0.24, 0.18, 0.3], // Matin
  [0.32, 0.28, 0.38], // Après-midi
  [0.68, 0.54, 0.45], // Soirée
  [0.86, 0.72, 0.62], // Nuit
];

export const FeatureBento: React.FC<FeatureBentoProps> = ({ t }) => {
  const [activeSlot, setActiveSlot] = useState(2); // Default: Soirée
  const intensities = SLOT_INTENSITY[activeSlot] ?? SLOT_INTENSITY[2];

  return (
    <section id="features" className="bg-[var(--bg-canvas)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl">
            {t.sectionTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            {t.sectionLead}
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Card A (Wide — Safety Heatmap & Itineraries) */}
          <article
            className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:col-span-7"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--brand-soft-ink)]">
                  <Layers className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{t.cardA.badge}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono-tabular text-[11px] font-semibold text-[var(--text-secondary)]">
                  <WifiOff className="h-3 w-3 text-[var(--brand-accent)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>{t.cardA.offlineBadge}</span>
                </span>
              </div>

              <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)] sm:text-2xl">
                {t.cardA.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t.cardA.desc}
              </p>
            </div>

            {/* Interactive Casablanca Vector Map Preview */}
            <div className="mt-6 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              {/* Time-of-day filter pills */}
              <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.cardA.densityLabel}>
                {t.cardA.slots.map((slot, idx) => {
                  const isActive = activeSlot === idx;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setActiveSlot(idx)}
                      aria-pressed={isActive}
                      className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors duration-150 active:scale-[0.97] ${
                        isActive
                          ? 'bg-[var(--brand-primary)] text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>

              {/* Stylized Vector Casablanca Neighborhoods */}
              <div className="relative overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[#0F0A2A] p-4 text-white">
                <svg
                  viewBox="0 0 480 180"
                  className="h-36 w-full"
                  role="img"
                  aria-label="Casablanca neighborhood awareness map preview"
                >
                  <defs>
                    <radialGradient id="heatMaarif" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity={intensities[0]} />
                      <stop offset="55%" stopColor="#5B4CF5" stopOpacity={intensities[0] * 0.65} />
                      <stop offset="100%" stopColor="#0F0A2A" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="heatSidi" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#7C6BFF" stopOpacity={intensities[1]} />
                      <stop offset="60%" stopColor="#3729B8" stopOpacity={intensities[1] * 0.55} />
                      <stop offset="100%" stopColor="#0F0A2A" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="heatRoches" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity={intensities[2]} />
                      <stop offset="60%" stopColor="#4334D6" stopOpacity={intensities[2] * 0.5} />
                      <stop offset="100%" stopColor="#0F0A2A" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Subtle street grid */}
                  <g stroke="rgba(180,174,255,0.14)" strokeWidth="1">
                    <path d="M0 44 L480 34" />
                    <path d="M0 98 L480 112" />
                    <path d="M0 148 L480 132" />
                    <path d="M88 0 L108 180" />
                    <path d="M235 0 L220 180" />
                    <path d="M366 0 L388 180" />
                  </g>

                  {/* Coastline curve */}
                  <path
                    d="M0 24 Q140 12 260 22 T480 14"
                    fill="none"
                    stroke="rgba(165, 243, 252, 0.3)"
                    strokeWidth="2"
                  />

                  {/* Choropleth glows */}
                  <circle cx="122" cy="108" r="68" fill="url(#heatMaarif)" />
                  <circle cx="246" cy="76" r="64" fill="url(#heatSidi)" />
                  <circle cx="386" cy="94" r="60" fill="url(#heatRoches)" />

                  {/* Neighborhood markers */}
                  <g>
                    <circle cx="122" cy="108" r="4.5" fill="#A5F3FC" />
                    <circle cx="246" cy="76" r="4.5" fill="#C4B5FD" />
                    <circle cx="386" cy="94" r="4.5" fill="#A5F3FC" />
                  </g>
                </svg>

                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  {t.cardA.zones.map((zone, i) => (
                    <div
                      key={zone}
                      className="flex items-center justify-between rounded-[8px] bg-white/8 px-2.5 py-1.5"
                    >
                      <span className="truncate font-medium text-[#E2E7F4]">{zone}</span>
                      <span className="font-mono-tabular ms-1 text-[11px] font-semibold text-[#A5F3FC]">
                        {Math.round(intensities[i] * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>

          {/* Card B (3-Step Anonymous Reporting) */}
          <article
            className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:col-span-5"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--brand-soft-ink)]">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{t.cardB.badge}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] rtl-mirror" strokeWidth={1.75} aria-hidden="true" />
              </div>

              <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                {t.cardB.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t.cardB.desc}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {t.cardB.steps.map((step) => (
                <div
                  key={step}
                  className="flex items-center justify-between rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <span>{step}</span>
                  <span className="h-2 w-2 rounded-full bg-[var(--brand-accent)]" aria-hidden="true" />
                </div>
              ))}
              <p className="mt-1 font-mono-tabular text-xs font-medium text-[var(--text-muted)]">
                {t.cardB.note}
              </p>
            </div>
          </article>

          {/* Card C (Nearby Police Stations & POIs) */}
          <article
            className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:col-span-5"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--brand-soft-ink)]">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{t.cardC.badge}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] rtl-mirror" strokeWidth={1.75} aria-hidden="true" />
              </div>

              <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                {t.cardC.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t.cardC.desc}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <div className="min-w-0">
                <p className="font-mono-tabular text-xs font-bold text-[var(--brand-accent)]">
                  {t.cardC.distance}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
                  {t.cardC.stationName}
                </p>
              </div>
              <a
                href="#install"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white transition-transform duration-150 active:scale-[0.97]"
              >
                <Navigation className="h-3.5 w-3.5 rtl-mirror" strokeWidth={2} aria-hidden="true" />
                <span>{t.cardC.action}</span>
              </a>
            </div>
          </article>

          {/* Card D (PWA Install & Offline First) */}
          <article
            className="flex flex-col justify-between rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:col-span-7"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--brand-soft-ink)]">
                  <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{t.cardD.badge}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] rtl-mirror" strokeWidth={1.75} aria-hidden="true" />
              </div>

              <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.015em] text-[var(--text-primary)] sm:text-2xl">
                {t.cardD.title}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {t.cardD.desc}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {t.cardD.chips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono-tabular text-xs font-semibold text-[var(--text-primary)]"
                >
                  {chip}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
