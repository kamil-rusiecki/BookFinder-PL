import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS, migrateSettings, originPatternForTemplate } from '../src/storage';

describe('ustawienia', () => {
  it('bezpiecznie migruje brak danych', () => {
    expect(migrateSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('zachowuje wyłączenie wbudowanego źródła', () => {
    expect(
      migrateSettings({
        consentGranted: true,
        builtInProviders: { legimi: false, storytel: true },
        customProviders: [],
      }),
    ).toMatchObject({
      consentGranted: true,
      builtInProviders: { legimi: false, storytel: true },
    });
  });

  it('wylicza dokładny wzorzec domeny HTTPS', () => {
    expect(originPatternForTemplate('https://books.example.test/search?q={title}')).toBe(
      'https://books.example.test/*',
    );
  });
});
