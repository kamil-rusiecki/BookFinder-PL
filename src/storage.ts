import { browser } from 'wxt/browser';

import type { BookFinderSettings, CustomProvider, DisplayProvider } from './types';

const SETTINGS_KEY = 'bookFinderSettings';

export const DEFAULT_SETTINGS: BookFinderSettings = {
  schemaVersion: 1,
  consentGranted: false,
  builtInProviders: {
    legimi: true,
    storytel: true,
  },
  customProviders: [],
};

function isCustomProvider(value: unknown): value is CustomProvider {
  if (!value || typeof value !== 'object') return false;
  const provider = value as Partial<CustomProvider>;
  return (
    typeof provider.id === 'string' &&
    typeof provider.name === 'string' &&
    typeof provider.enabled === 'boolean' &&
    typeof provider.searchUrlTemplate === 'string' &&
    !!provider.selectors &&
    typeof provider.selectors.item === 'string' &&
    typeof provider.selectors.title === 'string' &&
    typeof provider.selectors.link === 'string'
  );
}

export function migrateSettings(value: unknown): BookFinderSettings {
  if (!value || typeof value !== 'object') return structuredClone(DEFAULT_SETTINGS);
  const candidate = value as Partial<BookFinderSettings>;
  const builtIns = candidate.builtInProviders;

  return {
    schemaVersion: 1,
    consentGranted: candidate.consentGranted === true,
    builtInProviders: {
      legimi: builtIns?.legimi !== false,
      storytel: builtIns?.storytel !== false,
    },
    customProviders: Array.isArray(candidate.customProviders)
      ? candidate.customProviders.filter(isCustomProvider)
      : [],
  };
}

export async function getSettings(): Promise<BookFinderSettings> {
  const stored = await browser.storage.local.get(SETTINGS_KEY);
  return migrateSettings(stored[SETTINGS_KEY]);
}

export async function saveSettings(settings: BookFinderSettings): Promise<void> {
  await browser.storage.local.set({ [SETTINGS_KEY]: migrateSettings(settings) });
}

export function getDisplayProviders(settings: BookFinderSettings): DisplayProvider[] {
  const providers: DisplayProvider[] = [];
  if (settings.builtInProviders.legimi) providers.push({ id: 'legimi', name: 'Legimi' });
  if (settings.builtInProviders.storytel) providers.push({ id: 'storytel', name: 'Storytel' });
  for (const provider of settings.customProviders) {
    if (provider.enabled) providers.push({ id: provider.id, name: provider.name });
  }
  return providers;
}

export function originPatternForTemplate(template: string): string {
  const sampleUrl = template
    .replaceAll('{title}', 'tytul')
    .replaceAll('{author}', 'autor')
    .replaceAll('{isbn}', '9780000000000');
  const url = new URL(sampleUrl);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Dozwolone są wyłącznie adresy HTTPS bez danych logowania.');
  }
  return `${url.origin}/*`;
}
