import { render } from 'preact';
import { browser } from 'wxt/browser';

import { AvailabilityPanel } from '../src/content/AvailabilityPanel';
import { extractBook, findMountTarget } from '../src/extractors';
import { getDisplayProviders, getSettings } from '../src/storage';
import type { ProviderResult, SearchResponse } from '../src/types';

const ROOT_ID = 'bookfinder-pl-root';

export default defineContentScript({
  matches: [
    'https://lubimyczytac.pl/ksiazka/*',
    'https://www.goodreads.com/book/show/*',
  ],
  runAt: 'document_idle',
  async main() {
    let lastHref = '';
    let requestId = 0;
    let debounceTimer: number | undefined;

    const removePanel = () => {
      document.getElementById(ROOT_ID)?.remove();
    };

    const refresh = async (force = false) => {
      const href = location.href;
      if (!force && href === lastHref && document.getElementById(ROOT_ID)) return;
      lastHref = href;
      requestId += 1;
      const currentRequest = requestId;
      removePanel();

      const book = extractBook(document, location);
      if (!book) return;
      const mountTarget = findMountTarget(document, book.sourceSite);
      if (!mountTarget) return;

      const host = document.createElement('div');
      host.id = ROOT_ID;
      mountTarget.insertAdjacentElement('afterend', host);
      const shadow = host.attachShadow({ mode: 'open' });
      const root = document.createElement('div');
      shadow.append(root);

      const settings = await getSettings();
      if (currentRequest !== requestId) return;
      const providers = getDisplayProviders(settings);
      const renderState = (results: ProviderResult[], consentRequired: boolean) => {
        render(
          <AvailabilityPanel
            providers={providers}
            results={new Map(results.map((result) => [result.providerId, result]))}
            consentRequired={consentRequired}
            onOpenConsent={() => void browser.runtime.sendMessage({ type: 'OPEN_ONBOARDING' })}
          />,
          root,
        );
      };

      renderState([], !settings.consentGranted);
      if (!settings.consentGranted || !providers.length) return;

      try {
        const response = (await browser.runtime.sendMessage({
          type: 'SEARCH_BOOK',
          book,
        })) as SearchResponse;
        if (currentRequest === requestId) renderState(response.results, response.consentRequired);
      } catch {
        if (currentRequest !== requestId) return;
        renderState(
          providers.map((provider) => ({
            providerId: provider.id,
            status: 'error',
            errorCode: 'BACKGROUND_UNAVAILABLE',
          })),
          false,
        );
      }
    };

    const scheduleRefresh = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        const urlChanged = location.href !== lastHref;
        const panelMissing = !document.getElementById(ROOT_ID);
        if (urlChanged || panelMissing) void refresh(true);
      }, 300);
    };

    const observer = new MutationObserver(scheduleRefresh);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('popstate', () => void refresh(true));
    window.setInterval(() => {
      if (location.href !== lastHref) void refresh(true);
    }, 1_000);
    await refresh(true);
  },
});
