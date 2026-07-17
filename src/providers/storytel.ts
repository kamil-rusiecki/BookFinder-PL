import { chooseBestCandidate } from '../matching';
import type { BookFormat, BookMetadata, ProviderCandidate, ProviderResult } from '../types';
import { fetchWithTimeout, providerError, safeHttpsUrl, type Fetcher } from './common';

interface StorytelFormat {
  type?: 'ebook' | 'abook' | string;
  isReleased?: boolean;
}

interface StorytelItem {
  resultType?: string;
  title?: string;
  authors?: { name?: string }[];
  shareUrl?: string;
  formats?: StorytelFormat[];
}

interface StorytelResponse {
  items?: StorytelItem[];
}

export function parseStorytelResponse(payload: StorytelResponse): ProviderCandidate[] {
  return (payload.items ?? []).flatMap((item) => {
    if (item.resultType !== 'book' || !item.title || !item.shareUrl) return [];
    const url = safeHttpsUrl(item.shareUrl);
    if (!url || url.origin !== 'https://www.storytel.com') return [];
    url.search = '';
    url.hash = '';
    const formats: BookFormat[] = [];
    for (const format of item.formats ?? []) {
      if (!format.isReleased) continue;
      if (format.type === 'ebook' && !formats.includes('ebook')) formats.push('ebook');
      if (format.type === 'abook' && !formats.includes('audiobook')) formats.push('audiobook');
    }
    if (!formats.length) return [];
    return [
      {
        title: item.title,
        authors: (item.authors ?? []).flatMap((author) => (author.name ? [author.name] : [])),
        url: url.toString(),
        formats,
      },
    ];
  });
}

export async function searchStorytel(
  book: BookMetadata,
  fetcher: Fetcher = fetch,
): Promise<ProviderResult> {
  try {
    const url = new URL('https://api.storytel.net/search/client/web');
    url.searchParams.set('query', book.title);
    url.searchParams.set('store', 'STHP-PL');
    url.searchParams.set('searchFor', 'books');
    url.searchParams.set('includeFormats', 'abook,ebook');
    url.searchParams.set('page', '1');
    const response = await fetchWithTimeout(url.toString(), { credentials: 'omit' }, 8_000, fetcher);
    const payload = (await response.json()) as StorytelResponse;
    return chooseBestCandidate('storytel', book, parseStorytelResponse(payload));
  } catch (error) {
    return providerError('storytel', error);
  }
}
