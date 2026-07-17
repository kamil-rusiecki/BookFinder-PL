import { chooseBestCandidate } from '../matching';
import { originPatternForTemplate } from '../storage';
import type {
  BookMetadata,
  CustomProvider,
  ProviderCandidate,
  ProviderResult,
  TestBookInput,
} from '../types';
import { fetchWithTimeout, providerError, safeHttpsUrl, type Fetcher } from './common';

function assertSelector(document: Document, selector: string): void {
  const pairs: Record<string, string> = { '[': ']', '(': ')' };
  const stack: string[] = [];
  let quote: '"' | "'" | undefined;
  let escaped = false;
  for (const character of selector) {
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === '\\') {
      escaped = true;
      continue;
    }
    if (quote) {
      if (character === quote) quote = undefined;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (character in pairs) stack.push(pairs[character] ?? '');
    else if ((character === ']' || character === ')') && stack.pop() !== character) {
      throw new Error(`Niepoprawny selektor CSS: ${selector}`);
    }
  }
  if (stack.length || quote || escaped) throw new Error(`Niepoprawny selektor CSS: ${selector}`);
  document.querySelector(selector);
}

export function validateCustomProvider(provider: CustomProvider): void {
  if (!provider.id.trim() || !provider.name.trim()) throw new Error('Podaj nazwę źródła.');
  if (!/{(?:title|isbn)}/.test(provider.searchUrlTemplate)) {
    throw new Error('Szablon musi zawierać {title} lub {isbn}.');
  }
  originPatternForTemplate(provider.searchUrlTemplate);
  const document = new DOMParser().parseFromString('<html></html>', 'text/html');
  for (const selector of Object.values(provider.selectors)) {
    if (selector) assertSelector(document, selector);
  }
}

export function buildCustomSearchUrl(
  provider: CustomProvider,
  book: Pick<BookMetadata, 'title' | 'authors' | 'isbn'>,
): URL {
  validateCustomProvider(provider);
  const replacements: Record<string, string> = {
    title: book.title,
    author: book.authors.join(', '),
    isbn: book.isbn ?? '',
  };
  const rendered = provider.searchUrlTemplate.replace(
    /{(title|author|isbn)}/g,
    (_, key: string) => encodeURIComponent(replacements[key] ?? ''),
  );
  const url = safeHttpsUrl(rendered);
  if (!url) throw new Error('INVALID_SEARCH_URL');
  return url;
}

function elementText(item: Element, selector: string | undefined): string | undefined {
  if (!selector) return undefined;
  return item.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() || undefined;
}

export function parseCustomHtml(
  provider: CustomProvider,
  html: string,
  responseUrl: string,
): ProviderCandidate[] {
  validateCustomProvider(provider);
  const sourceUrl = safeHttpsUrl(responseUrl);
  if (!sourceUrl) throw new Error('INVALID_RESPONSE_URL');
  const expectedOrigin = new URL(originPatternForTemplate(provider.searchUrlTemplate).slice(0, -2)).origin;
  if (sourceUrl.origin !== expectedOrigin) throw new Error('CROSS_ORIGIN_REDIRECT');

  const document = new DOMParser().parseFromString(html, 'text/html');
  return Array.from(document.querySelectorAll(provider.selectors.item)).flatMap((item) => {
    const title = elementText(item, provider.selectors.title);
    const author = elementText(item, provider.selectors.author);
    const isbn = elementText(item, provider.selectors.isbn);
    const linkElement = item.querySelector(provider.selectors.link);
    const href = linkElement?.getAttribute('href');
    const url = href ? safeHttpsUrl(href, sourceUrl.toString()) : null;
    if (!title || !url || url.origin !== expectedOrigin) return [];
    return [
      {
        title,
        authors: author ? [author] : [],
        url: url.toString(),
        ...(isbn ? { isbn } : {}),
      },
    ];
  });
}

export async function searchCustomProvider(
  provider: CustomProvider,
  book: BookMetadata,
  fetcher: Fetcher = fetch,
): Promise<ProviderResult> {
  try {
    const url = buildCustomSearchUrl(provider, book);
    const response = await fetchWithTimeout(
      url.toString(),
      { credentials: 'omit', redirect: 'error', method: 'GET' },
      8_000,
      fetcher,
    );
    const candidates = parseCustomHtml(provider, await response.text(), response.url || url.toString());
    return chooseBestCandidate(provider.id, book, candidates);
  } catch (error) {
    return providerError(provider.id, error);
  }
}

export function testInputToBook(input: TestBookInput): BookMetadata {
  return {
    title: input.title,
    authors: input.author ? [input.author] : [],
    ...(input.isbn ? { isbn: input.isbn } : {}),
    sourceSite: 'lubimyczytac',
  };
}
