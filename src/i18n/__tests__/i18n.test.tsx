import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import ar from '../ar.json';
import en from '../en.json';
import fr from '../fr.json';
import { I18nProvider, useI18n } from '../index';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const fk = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, fk));
    } else {
      keys.push(fk);
    }
  }
  return keys.sort();
}

const LocaleHarness = () => {
  const { language, dir, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="title">{t('app.name')}</span>
      <button type="button" onClick={() => setLanguage('en')}>
        EN
      </button>
      <button type="button" onClick={() => setLanguage('ar')}>
        AR
      </button>
      <button type="button" onClick={() => setLanguage('fr')}>
        FR
      </button>
    </div>
  );
};

describe('i18n parity and RTL/LTR direction switching', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('maintains identical leaf keys across fr, en, and ar', () => {
    const frKeys = collectKeys(fr);
    const enKeys = collectKeys(en);
    const arKeys = collectKeys(ar);
    expect(enKeys).toEqual(frKeys);
    expect(arKeys).toEqual(frKeys);
  });

  it('updates document html lang and dir cleanly across fr, en, and ar', () => {
    localStorage.setItem('amin_language', 'en');
    render(
      <I18nProvider>
        <LocaleHarness />
      </I18nProvider>
    );

    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(screen.getByTestId('dir')).toHaveTextContent('ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    fireEvent.click(screen.getByRole('button', { name: 'AR' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('ar');
    expect(screen.getByTestId('dir')).toHaveTextContent('rtl');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');

    fireEvent.click(screen.getByRole('button', { name: 'FR' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
    expect(screen.getByTestId('dir')).toHaveTextContent('ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'fr');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  });
});
