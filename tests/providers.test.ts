import { describe, expect, it, vi } from 'vitest';

import { buildCustomSearchUrl, parseCustomHtml, validateCustomProvider } from '../src/providers/custom';
import { parseLegimiResponse, searchLegimi } from '../src/providers/legimi';
import { parseStorytelResponse, searchStorytel } from '../src/providers/storytel';
import type { CustomProvider } from '../src/types';

const customProvider: CustomProvider = {
  id: 'example',
  name: 'Example',
  enabled: true,
  searchUrlTemplate: 'https://example.test/search?q={title}&author={author}',
  selectors: {
    item: '.result',
    title: '.title',
    author: '.author',
    link: 'a.details',
    isbn: '.isbn',
  },
};

describe('Legimi', () => {
  it('pomija książki wyłącznie papierowe', () => {
    expect(
      parseLegimiResponse({
        books: [{ title: 'Solaris', author: 'Stanisław Lem', url: '/ebook/solaris' }],
      }),
    ).toEqual([]);
  });

  it('zwraca bezpośredni URL i formaty cyfrowe', () => {
    expect(
      parseLegimiResponse({
        books: [
          {
            title: 'Solaris',
            author: 'Stanisław Lem',
            url: '/ebook/solaris',
            isEbook: true,
            isAudio: true,
          },
        ],
      })[0],
    ).toMatchObject({
      title: 'Solaris',
      url: 'https://www.legimi.pl/ebook/solaris',
      formats: ['ebook', 'audiobook'],
    });
  });

  it('wykonuje jedno zapytanie i mapuje błąd HTTP', async () => {
    const fetcher = async () => new Response('', { status: 503 });
    const spy = vi.fn(fetcher) as unknown as typeof fetch;
    await expect(
      searchLegimi(
        { title: 'Solaris', authors: ['Stanisław Lem'], sourceSite: 'lubimyczytac' },
        spy,
      ),
    ).resolves.toMatchObject({ status: 'error', errorCode: 'HTTP_503' });
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('Storytel', () => {
  it('usuwa parametry śledzące i pomija niewydane formaty', () => {
    const candidates = parseStorytelResponse({
      items: [
        {
          resultType: 'book',
          title: 'Projekt Hail Mary',
          authors: [{ name: 'Andy Weir' }],
          shareUrl: 'https://www.storytel.com/pl/books/projekt-hail-mary-123?utm_source=internal',
          formats: [
            { type: 'ebook', isReleased: true },
            { type: 'abook', isReleased: false },
          ],
        },
      ],
    });
    expect(candidates[0]).toMatchObject({
      url: 'https://www.storytel.com/pl/books/projekt-hail-mary-123',
      formats: ['ebook'],
    });
  });

  it('mapuje niepoprawny JSON na błąd dostawcy', async () => {
    const fetcher = vi.fn(async () => new Response('not-json', { status: 200 })) as unknown as typeof fetch;
    await expect(
      searchStorytel(
        { title: 'Solaris', authors: ['Stanisław Lem'], sourceSite: 'lubimyczytac' },
        fetcher,
      ),
    ).resolves.toMatchObject({ status: 'error', errorCode: 'UNAVAILABLE' });
    expect(fetcher).toHaveBeenCalledOnce();
  });
});

describe('własny adapter HTML', () => {
  it('koduje placeholdery i nie wysyła danych logowania', () => {
    const url = buildCustomSearchUrl(customProvider, {
      title: 'Żółty świat',
      authors: ['Jan Kowalski'],
    });
    expect(url.searchParams.get('q')).toBe('Żółty świat');
    expect(url.searchParams.get('author')).toBe('Jan Kowalski');
  });

  it('parsuje tylko linki z tej samej domeny', () => {
    const html = `
      <article class="result"><h2 class="title">Solaris</h2><p class="author">Stanisław Lem</p><span class="isbn">9780000000001</span><a class="details" href="/book/solaris">Czytaj</a></article>
      <article class="result"><h2 class="title">Obcy link</h2><a class="details" href="https://evil.test/book">Czytaj</a></article>`;
    expect(parseCustomHtml(customProvider, html, 'https://example.test/search?q=x')).toEqual([
      {
        title: 'Solaris',
        authors: ['Stanisław Lem'],
        isbn: '9780000000001',
        url: 'https://example.test/book/solaris',
      },
    ]);
  });

  it('odrzuca HTTP, dane logowania i brak placeholdera', () => {
    expect(() =>
      validateCustomProvider({ ...customProvider, searchUrlTemplate: 'http://example.test/?q={title}' }),
    ).toThrow();
    expect(() =>
      validateCustomProvider({ ...customProvider, searchUrlTemplate: 'https://user@example.test/?q={title}' }),
    ).toThrow();
    expect(() =>
      validateCustomProvider({ ...customProvider, searchUrlTemplate: 'https://example.test/search' }),
    ).toThrow();
  });

  it('odrzuca niepoprawny selektor CSS', () => {
    expect(() =>
      validateCustomProvider({
        ...customProvider,
        selectors: { ...customProvider.selectors, item: '[broken' },
      }),
    ).toThrow();
  });
});
