import { describe, expect, it } from 'vitest';

import {
  detectSourceSite,
  extractGoodreads,
  extractLubimyCzytac,
  findMountTarget,
} from '../src/extractors';

describe('ekstraktor Lubimy Czytać', () => {
  it('preferuje JSON-LD typu Book', () => {
    document.head.innerHTML = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: 'Projekt Hail Mary',
      isbn: '9788328738287',
      author: { '@type': 'Person', name: 'Andy Weir' },
    })}</script>`;
    expect(extractLubimyCzytac(document)).toEqual({
      title: 'Projekt Hail Mary',
      authors: ['Andy Weir'],
      isbn: '9788328738287',
      sourceSite: 'lubimyczytac',
    });
  });

  it('używa DOM po uszkodzonym JSON-LD', () => {
    document.body.innerHTML = `
      <script type="application/ld+json">{broken</script>
      <h1> Solaris </h1><div class="book__author"><a>Stanisław Lem</a></div>`;
    expect(extractLubimyCzytac(document)?.authors).toEqual(['Stanisław Lem']);
  });

  it('osadza panel pod sekcją dodawania książki do biblioteczki', () => {
    document.body.innerHTML = `
      <section id="container-book">
        <div class="title-container"><h1 class="book__title">Solaris</h1></div>
        <div class="book__desc"><span class="author"><a>Stanisław Lem</a></span></div>
        <section class="add-book-to-library"></section>
      </section>`;

    expect(findMountTarget(document, 'lubimyczytac')?.className).toBe(
      'add-book-to-library',
    );
  });

  it('obsługuje wariant sekcji biblioteczki dla niezalogowanego użytkownika', () => {
    document.body.innerHTML = `
      <section id="container-book">
        <div class="book__desc"><span class="author"><a>Stanisław Lem</a></span></div>
        <section class="library-simple"></section>
      </section>`;

    expect(findMountTarget(document, 'lubimyczytac')?.className).toBe('library-simple');
  });
});

describe('ekstraktor Goodreads', () => {
  it('odczytuje schema.org Book z tytułem, autorem i ISBN', () => {
    document.head.innerHTML = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: 'Project Hail Mary',
      isbn: '9780593135204',
      author: [{ '@type': 'Person', name: 'Andy Weir' }],
    })}</script>`;
    document.body.innerHTML = `
      <main class="PageFrame__main BookPage">
        <div class="BookPageTitleSection"><h1>Project Hail Mary</h1></div>
      </main>`;

    expect(extractGoodreads(document)).toEqual({
      title: 'Project Hail Mary',
      authors: ['Andy Weir'],
      isbn: '9780593135204',
      sourceSite: 'goodreads',
    });
    expect(findMountTarget(document, 'goodreads')?.className).toBe('BookPageTitleSection');
  });

  it('używa widocznego tytułu i autora po uszkodzonym JSON-LD', () => {
    document.body.innerHTML = `
      <script type="application/ld+json">{broken</script>
      <h1>Project Hail Mary</h1>
      <a class="ContributorLink" href="/author/show/6540057.Andy_Weir">Andy Weir</a>`;
    expect(extractGoodreads(document)).toMatchObject({
      title: 'Project Hail Mary',
      authors: ['Andy Weir'],
      sourceSite: 'goodreads',
    });
  });
});

describe('rozpoznawanie stron', () => {
  it('rozpoznaje stronę konkretnej książki Goodreads', () => {
    const location = new URL(
      'https://www.goodreads.com/book/show/54493401-project-hail-mary',
    ) as unknown as Location;
    expect(detectSourceSite(location)).toBe('goodreads');
  });

  it('ignoruje listę wyszukiwania Goodreads', () => {
    const location = new URL(
      'https://www.goodreads.com/search?q=Project+Hail+Mary',
    ) as unknown as Location;
    expect(detectSourceSite(location)).toBeNull();
  });
});
