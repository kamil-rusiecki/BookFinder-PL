import { chooseBestCandidate } from '../matching';
import type { BookFormat, BookMetadata, ProviderCandidate, ProviderResult } from '../types';
import { fetchWithTimeout, providerError, safeHttpsUrl, type Fetcher } from './common';

interface LegimiBook {
  title?: string;
  author?: string;
  authors?: string | string[];
  url?: string;
  isbn?: string;
  isAudio?: boolean;
  isEbook?: boolean;
}

interface LegimiResponse {
  books?: LegimiBook[];
}

function authorsOf(book: LegimiBook): string[] {
  const authors = book.authors ?? book.author;
  if (Array.isArray(authors)) return authors.filter(Boolean);
  return authors ? [authors] : [];
}

export function parseLegimiResponse(payload: LegimiResponse): ProviderCandidate[] {
  return (payload.books ?? []).flatMap((book) => {
    const formats: BookFormat[] = [];
    if (book.isEbook) formats.push('ebook');
    if (book.isAudio) formats.push('audiobook');
    const url = book.url ? safeHttpsUrl(book.url, 'https://www.legimi.pl') : null;
    if (!book.title || !url || !formats.length) return [];
    return [
      {
        title: book.title,
        authors: authorsOf(book),
        url: url.toString(),
        ...(book.isbn ? { isbn: book.isbn } : {}),
        formats,
      },
    ];
  });
}

export async function searchLegimi(
  book: BookMetadata,
  fetcher: Fetcher = fetch,
): Promise<ProviderResult> {
  try {
    const url = new URL('https://www.legimi.pl/api/search');
    url.searchParams.set('searchPhrase', book.title);
    url.searchParams.set('limit', '10');
    const response = await fetchWithTimeout(url.toString(), { credentials: 'omit' }, 8_000, fetcher);
    const payload = (await response.json()) as LegimiResponse;
    return chooseBestCandidate('legimi', book, parseLegimiResponse(payload));
  } catch (error) {
    return providerError('legimi', error);
  }
}
