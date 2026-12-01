import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const i18nDir = path.resolve(__dirname, '../src/i18n');
const locales = ['fr', 'en', 'ar'];

function collectKeys(obj, prefix = '') {
  const keys = [];
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return keys;
  }
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

const dicts = {};
const keySets = {};

for (const locale of locales) {
  const filePath = path.join(i18nDir, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`[check:i18n] Missing locale file: ${filePath}`);
    process.exit(1);
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  dicts[locale] = parsed;
  keySets[locale] = new Set(collectKeys(parsed));
}

const referenceLocale = 'fr';
const referenceKeys = keySets[referenceLocale];
let hasError = false;

for (const locale of locales) {
  if (locale === referenceLocale) continue;
  const currentKeys = keySets[locale];

  const missing = [...referenceKeys].filter((k) => !currentKeys.has(k));
  const extra = [...currentKeys].filter((k) => !referenceKeys.has(k));

  if (missing.length > 0) {
    hasError = true;
    console.error(`[check:i18n] Missing keys in ${locale}.json (present in ${referenceLocale}.json):`);
    for (const k of missing) console.error(`  - ${k}`);
  }
  if (extra.length > 0) {
    hasError = true;
    console.error(`[check:i18n] Unexpected extra keys in ${locale}.json (not in ${referenceLocale}.json):`);
    for (const k of extra) console.error(`  + ${k}`);
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`[check:i18n] OK: ${locales.join(', ')} all have ${referenceKeys.size} matching keys.`);
