import { browser } from 'wxt/browser';

import { searchCustomProvider } from './providers/custom';
import { providerError } from './providers/common';
import { searchLegimi } from './providers/legimi';
import { searchStorytel } from './providers/storytel';
import { getSettings, originPatternForTemplate } from './storage';
import type { BookMetadata, ProviderResult, SearchResponse } from './types';

export async function searchAllProviders(book: BookMetadata): Promise<SearchResponse> {
  const settings = await getSettings();
  if (!settings.consentGranted) return { consentRequired: true, results: [] };

  const searches: { id: string; promise: Promise<ProviderResult> }[] = [];
  if (settings.builtInProviders.legimi) {
    searches.push({ id: 'legimi', promise: searchLegimi(book) });
  }
  if (settings.builtInProviders.storytel) {
    searches.push({ id: 'storytel', promise: searchStorytel(book) });
  }

  for (const provider of settings.customProviders) {
    if (!provider.enabled) continue;
    searches.push(
      {
        id: provider.id,
        promise: (async () => {
          try {
            const origin = originPatternForTemplate(provider.searchUrlTemplate);
            const hasPermission = await browser.permissions.contains({ origins: [origin] });
            return hasPermission
              ? searchCustomProvider(provider, book)
              : { providerId: provider.id, status: 'permission_required' as const };
          } catch (error) {
            return providerError(provider.id, error);
          }
        })(),
      },
    );
  }

  const settled = await Promise.allSettled(searches.map((search) => search.promise));
  return {
    consentRequired: false,
    results: settled.map((result, index) =>
      result.status === 'fulfilled'
        ? result.value
        : {
            providerId: searches[index]?.id ?? `provider-${index}`,
            status: 'error' as const,
            errorCode: 'UNEXPECTED',
          },
    ),
  };
}
