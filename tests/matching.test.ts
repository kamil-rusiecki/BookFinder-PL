import { describe, expect, it } from 'vitest';

import {
  authorSimilarity,
  chooseBestCandidate,
  normalizeText,
  scoreCandidate,
  titleSimilarity,
} from '../src/matching';
import type { BookMetadata } from '../src/types';

const book: BookMetadata = {
  title: 'Projekt Hail Mary',
  authors: ['Andy Weir'],
  isbn: '978-83-287-3828-7',
  sourceSite: 'lubimyczytac',
};

describe('normalizacja i dopasowanie', () => {
  it('usuwa polskie znaki, interpunkcję i nadmiarowe odstępy', () => {
    expect(normalizeText('  Żółć: próba!  ')).toBe('zolc proba');
  });

  it('nie zależy od kolejności imienia i nazwiska', () => {
    expect(authorSimilarity(['Andy Weir'], ['Weir, Andy'])).toBe(1);
  });

  it('uznaje zgodny ISBN za pewne trafienie', () => {
    expect(
      scoreCandidate(book, {
        title: 'Inny tytuł',
        authors: [],
        isbn: '9788328738287',
        url: 'https://example.test/book',
      }).status,
    ).toBe('found');
  });

  it('nie karze za inny ISBN wydania cyfrowego', () => {
    expect(
      scoreCandidate(book, {
        title: 'Projekt Hail Mary',
        authors: ['Andy Weir'],
        isbn: '9780000000002',
        url: 'https://example.test/book',
      }).status,
    ).toBe('found');
  });

  it('oznacza dokładny tytuł bez autora jako możliwe trafienie', () => {
    expect(
      scoreCandidate(book, {
        title: 'Projekt Hail Mary',
        authors: [],
        url: 'https://example.test/book',
      }).status,
    ).toBe('possible');
  });

  it('odrzuca luźno podobny pierwszy wynik', () => {
    expect(titleSimilarity(book.title, 'Project Hail Mary: Book Summary & Analysis')).toBeLessThan(0.95);
    expect(
      chooseBestCandidate('test', book, [
        {
          title: 'Project Hail Mary: Book Summary & Analysis',
          authors: ['Briefly Summaries'],
          url: 'https://example.test/summary',
        },
      ]).status,
    ).toBe('not_found');
  });
});
