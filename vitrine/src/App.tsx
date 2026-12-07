import React, { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { TRANSLATIONS, type Lang } from './i18n/translations';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DisclaimerStrip } from './components/DisclaimerStrip';
import { FeatureBento } from './components/FeatureBento';
import { SafetySpotlight } from './components/SafetySpotlight';
import { PrivacySection } from './components/PrivacySection';
import { InstallGuide } from './components/InstallGuide';
import { FaqSection } from './components/FaqSection';
import { ClosingFooter } from './components/ClosingFooter';
import type { SafetyTier } from './components/PhoneDemo';

export const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('fr');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeTier, setActiveTier] = useState<SafetyTier>('green');

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = t.meta.dir;
    html.setAttribute('data-theme', theme);
    document.title = t.meta.title;
  }, [lang, theme, t.meta.dir, t.meta.title]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Navbar
          t={t.nav}
          lang={lang}
          onLangChange={setLang}
          theme={theme}
          onThemeToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        />

        <main>
          <HeroSection
            t={t.hero}
            phoneT={t.phone}
            activeTier={activeTier}
            onTierChange={setActiveTier}
          />
          <DisclaimerStrip t={t.disclaimer} />
          <FeatureBento t={t.bento} />
          <SafetySpotlight
            t={t.safetySpotlight}
            activeTier={activeTier}
            onTierChange={setActiveTier}
          />
          <PrivacySection t={t.privacy} />
          <InstallGuide t={t.install} />
          <FaqSection t={t.faq} />
        </main>

        <ClosingFooter
          closingT={t.closing}
          footerT={t.footer}
          navT={t.nav}
          lang={lang}
          onLangChange={setLang}
        />
      </div>
    </MotionConfig>
  );
};

export default App;
