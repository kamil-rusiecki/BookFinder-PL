import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSettings: vi.fn(),
  contains: vi.fn(),
  legimi: vi.fn(),
  storytel: vi.fn(),
  custom: vi.fn(),
  originPattern: vi.fn(),
}));

vi.mock('wxt/browser', () => ({
  browser: { permissions: { contains: mocks.contains } },
}));
vi.mock('../src/storage', () => ({
  getSettings: mocks.getSettings,
  originPatternForTemplate: mocks.originPattern,
}));
vi.mock('../src/providers/legimi', () => ({ searchLegimi: mocks.legimi }));
vi.mock('../src/providers/storytel', () => ({ searchStorytel: mocks.storytel }));
vi.mock('../src/providers/custom', () => ({ searchCustomProvider: mocks.custom }));

import { searchAllProviders } from '../src/coordinator';
import type { BookFinderSettings, BookMetadata } from '../src/types';

const book: BookMetadata = {
  title: 'Solaris',
  authors: ['Stanisław Lem'],
  sourceSite: 'lubimyczytac',
};

function settings(overrides: Partial<BookFinderSettings> = {}): BookFinderSettings {
  return {
    schemaVersion: 1,
    consentGranted: true,
    builtInProviders: { legimi: true, storytel: true },
    customProviders: [],
    ...overrides,
  };
}

describe('koordynator wyszukiwania', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.legimi.mockResolvedValue({ providerId: 'legimi', status: 'not_found' });
    mocks.storytel.mockResolvedValue({ providerId: 'storytel', status: 'not_found' });
    mocks.custom.mockResolvedValue({ providerId: 'custom', status: 'not_found' });
    mocks.originPattern.mockReturnValue('https://example.test/*');
  });

  it('nie wysyła żadnego zapytania bez zgody', async () => {
    mocks.getSettings.mockResolvedValue(settings({ consentGranted: false }));
    await expect(searchAllProviders(book)).resolves.toEqual({ consentRequired: true, results: [] });
    expect(mocks.legimi).not.toHaveBeenCalled();
    expect(mocks.storytel).not.toHaveBeenCalled();
    expect(mocks.custom).not.toHaveBeenCalled();
  });

  it('uruchamia każde włączone źródło dokładnie raz', async () => {
    mocks.getSettings.mockResolvedValue(
      settings({
        customProviders: [
          {
            id: 'custom',
            name: 'Custom',
            enabled: true,
            searchUrlTemplate: 'https://example.test/?q={title}',
            selectors: { item: '.item', title: '.title', link: 'a' },
          },
        ],
      }),
    );
    mocks.contains.mockResolvedValue(true);
    const response = await searchAllProviders(book);
    expect(response.consentRequired).toBe(false);
    expect(mocks.legimi).toHaveBeenCalledOnce();
    expect(mocks.storytel).toHaveBeenCalledOnce();
    expect(mocks.custom).toHaveBeenCalledOnce();
  });

  it('nie odpytuje własnej domeny bez uprawnienia', async () => {
    mocks.getSettings.mockResolvedValue(
      settings({
        builtInProviders: { legimi: false, storytel: false },
        customProviders: [
          {
            id: 'custom',
            name: 'Custom',
            enabled: true,
            searchUrlTemplate: 'https://example.test/?q={title}',
            selectors: { item: '.item', title: '.title', link: 'a' },
          },
        ],
      }),
    );
    mocks.contains.mockResolvedValue(false);
    await expect(searchAllProviders(book)).resolves.toMatchObject({
      results: [{ providerId: 'custom', status: 'permission_required' }],
    });
    expect(mocks.custom).not.toHaveBeenCalled();
  });

  it('izoluje uszkodzoną konfigurację własnego źródła', async () => {
    mocks.getSettings.mockResolvedValue(
      settings({
        customProviders: [
          {
            id: 'custom',
            name: 'Custom',
            enabled: true,
            searchUrlTemplate: 'broken',
            selectors: { item: '.item', title: '.title', link: 'a' },
          },
        ],
      }),
    );
    mocks.originPattern.mockImplementation(() => {
      throw new Error('INVALID_SEARCH_URL');
    });
    const response = await searchAllProviders(book);
    expect(response.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ providerId: 'legimi' }),
        expect.objectContaining({ providerId: 'storytel' }),
        expect.objectContaining({ providerId: 'custom', status: 'error' }),
      ]),
    );
  });
});
