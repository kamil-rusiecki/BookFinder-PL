import { browser } from 'wxt/browser';

import { searchAllProviders } from '../src/coordinator';
import { searchCustomProvider, testInputToBook } from '../src/providers/custom';
import type { RuntimeMessage } from '../src/types';

async function openOnboarding(): Promise<void> {
  await browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') });
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') void openOnboarding();
  });

  browser.action.onClicked.addListener(() => {
    void browser.runtime.openOptionsPage();
  });

  browser.runtime.onMessage.addListener((message: unknown) => {
    const runtimeMessage = message as RuntimeMessage;
    if (runtimeMessage.type === 'SEARCH_BOOK') {
      return searchAllProviders(runtimeMessage.book);
    }
    if (runtimeMessage.type === 'OPEN_ONBOARDING') {
      return openOnboarding();
    }
    if (runtimeMessage.type === 'TEST_CUSTOM_PROVIDER') {
      return searchCustomProvider(
        runtimeMessage.provider,
        testInputToBook(runtimeMessage.book),
      );
    }
    return undefined;
  });
});
