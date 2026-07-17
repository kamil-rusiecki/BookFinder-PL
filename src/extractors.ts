import type { BookMetadata, SourceSite } from './types';

interface JsonLdBook {
  '@type'?: string | string[];
  name?: string;
  isbn?: string | number;
  author?: unknown;
  '@graph'?: unknown[];
}

function clean(value: string | null | undefined): string | undefined {
  const cleaned = value?.replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

function authorNames(value: unknown): string[] {
  const items = Array.isArray(value) ? value : value ? [value] : [];
  return items
    .map((item) => {
      if (typeof item === 'string') return clean(item);
      if (item && typeof item === 'object' && 'name' in item) {
        return clean(String((item as { name?: unknown }).name ?? ''));
      }
      return undefined;
    })
    .filter((item): item is string => Boolean(item));
}

function isBookType(type: JsonLdBook['@type']): boolean {
  return Array.isArray(type) ? type.includes('Book') : type === 'Book';
}

function walkJsonLd(value: unknown): JsonLdBook[] {
  if (Array.isArray(value)) return value.flatMap(walkJsonLd);
  if (!value || typeof value !== 'object') return [];
  const node = value as JsonLdBook;
  const nested = node['@graph'] ? walkJsonLd(node['@graph']) : [];
  return isBookType(node['@type']) ? [node, ...nested] : nested;
}

function extractJsonLdBook(
  document: Document,
  sourceSite: SourceSite,
): BookMetadata | null {
  for (const script of document.querySelectorAll<HTMLScriptElement>(
    'script[type="application/ld+json"]',
  )) {
    try {
      const books = walkJsonLd(JSON.parse(script.textContent || 'null'));
      for (const book of books) {
        const title = clean(book.name);
        if (!title) continue;
        const authors = authorNames(book.author);
        const isbn = clean(book.isbn === undefined ? undefined : String(book.isbn));
        return {
          title,
          authors,
          ...(isbn ? { isbn } : {}),
          sourceSite,
        };
      }
    } catch {
      // Invalid JSON-LD should not prevent a site-specific DOM fallback.
    }
  }
  return null;
}

function findIsbnInText(document: Document): string | undefined {
  const candidates = Array.from(
    document.querySelectorAll('[itemprop="isbn"], dt, th'),
  );
  for (const element of candidates) {
    const text = clean(element.textContent);
    if (!text || (!/isbn/i.test(text) && !element.matches('[itemprop="isbn"]'))) {
      continue;
    }
    const combined = `${text} ${clean(element.nextElementSibling?.textContent) ?? ''}`;
    const match = combined.match(/(?:97[89][\s-]?)?(?:\d[\s-]?){9}[\dX]/i);
    if (match) return match[0].replace(/[\s-]/g, '');
  }
  return undefined;
}

export function extractLubimyCzytac(document: Document): BookMetadata | null {
  const jsonLd = extractJsonLdBook(document, 'lubimyczytac');
  if (jsonLd) return jsonLd;

  const title = clean(document.querySelector('h1')?.textContent);
  if (!title) return null;
  const authors = Array.from(
    document.querySelectorAll('[itemprop="author"], .book__author a, .author a'),
  )
    .map((element) => clean(element.textContent))
    .filter((value): value is string => Boolean(value));
  const isbn = findIsbnInText(document);
  return {
    title,
    authors: [...new Set(authors)],
    ...(isbn ? { isbn } : {}),
    sourceSite: 'lubimyczytac',
  };
}

export function extractGoodreads(document: Document): BookMetadata | null {
  const jsonLd = extractJsonLdBook(document, 'goodreads');
  if (jsonLd) return jsonLd;

  const title = clean(document.querySelector('h1')?.textContent);
  if (!title) return null;
  const authors = Array.from(
    document.querySelectorAll('a.ContributorLink[href*="/author/show/"]'),
  )
    .map((element) => clean(element.textContent))
    .filter((value): value is string => Boolean(value));
  const isbn = findIsbnInText(document);
  return {
    title,
    authors: [...new Set(authors)],
    ...(isbn ? { isbn } : {}),
    sourceSite: 'goodreads',
  };
}

export function detectSourceSite(location: Location): SourceSite | null {
  if (location.hostname === 'lubimyczytac.pl' && location.pathname.startsWith('/ksiazka/')) {
    return 'lubimyczytac';
  }
  if (
    (location.hostname === 'www.goodreads.com' || location.hostname === 'goodreads.com') &&
    location.pathname.startsWith('/book/show/')
  ) {
    return 'goodreads';
  }
  return null;
}

export function extractBook(document: Document, location: Location): BookMetadata | null {
  const source = detectSourceSite(location);
  if (source === 'lubimyczytac') return extractLubimyCzytac(document);
  if (source === 'goodreads') return extractGoodreads(document);
  return null;
}

export function findMountTarget(document: Document, source: SourceSite): Element | null {
  if (source === 'goodreads') {
    return document.querySelector('.BookPageTitleSection') ?? document.querySelector('h1');
  }
  return (
    document.querySelector('section.add-book-to-library') ??
    document.querySelector('section.library-simple') ??
    document.querySelector('#container-book .book__desc .author') ??
    document.querySelector('.book__desc .author') ??
    document.querySelector('.book__title') ??
    document.querySelector('h1')
  );
}
