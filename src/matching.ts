import type { BookMetadata, ProviderCandidate, ProviderResult, ProviderStatus } from './types';

export function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('pl-PL')
    .replaceAll('ł', 'l')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeIsbn(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const normalized = value.replace(/[^0-9X]/gi, '').toUpperCase();
  return normalized.length === 10 || normalized.length === 13 ? normalized : undefined;
}

function jaroSimilarity(left: string, right: string): number {
  if (left === right) return 1;
  if (!left.length || !right.length) return 0;

  const distance = Math.max(Math.floor(Math.max(left.length, right.length) / 2) - 1, 0);
  const leftMatches = new Array<boolean>(left.length).fill(false);
  const rightMatches = new Array<boolean>(right.length).fill(false);
  let matches = 0;

  for (let i = 0; i < left.length; i += 1) {
    const start = Math.max(0, i - distance);
    const end = Math.min(i + distance + 1, right.length);
    for (let j = start; j < end; j += 1) {
      if (rightMatches[j] || left[i] !== right[j]) continue;
      leftMatches[i] = true;
      rightMatches[j] = true;
      matches += 1;
      break;
    }
  }

  if (matches === 0) return 0;
  const leftSequence: string[] = [];
  const rightSequence: string[] = [];
  for (let i = 0; i < left.length; i += 1) {
    if (leftMatches[i]) leftSequence.push(left[i] ?? '');
  }
  for (let i = 0; i < right.length; i += 1) {
    if (rightMatches[i]) rightSequence.push(right[i] ?? '');
  }
  let transpositions = 0;
  for (let i = 0; i < leftSequence.length; i += 1) {
    if (leftSequence[i] !== rightSequence[i]) transpositions += 1;
  }

  return (
    (matches / left.length + matches / right.length + (matches - transpositions / 2) / matches) /
    3
  );
}

export function titleSimilarity(left: string, right: string): number {
  const a = normalizeText(left);
  const b = normalizeText(right);
  const jaro = jaroSimilarity(a, b);
  let prefix = 0;
  while (prefix < Math.min(4, a.length, b.length) && a[prefix] === b[prefix]) prefix += 1;
  return jaro + prefix * 0.1 * (1 - jaro);
}

function authorTokens(authors: string[]): Set<string> {
  return new Set(
    authors
      .flatMap((author) => normalizeText(author).split(' '))
      .filter((token) => token.length > 1),
  );
}

export function authorSimilarity(left: string[], right: string[]): number | undefined {
  const a = authorTokens(left);
  const b = authorTokens(right);
  if (!a.size || !b.size) return undefined;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = new Set([...a, ...b]).size;
  return union ? intersection / union : undefined;
}

export interface CandidateScore {
  status: Extract<ProviderStatus, 'found' | 'possible' | 'not_found'>;
  confidence: number;
}

export function scoreCandidate(book: BookMetadata, candidate: ProviderCandidate): CandidateScore {
  const sourceIsbn = normalizeIsbn(book.isbn);
  const candidateIsbn = normalizeIsbn(candidate.isbn);
  if (sourceIsbn && candidateIsbn && sourceIsbn === candidateIsbn) {
    return { status: 'found', confidence: 1 };
  }

  const title = titleSimilarity(book.title, candidate.title);
  const author = authorSimilarity(book.authors, candidate.authors);
  if (title >= 0.95 && author !== undefined && author >= 0.8) {
    return { status: 'found', confidence: Math.min(1, title * 0.7 + author * 0.3) };
  }
  if (
    (title >= 0.85 && author !== undefined && author >= 0.5) ||
    (title === 1 && author === undefined)
  ) {
    return { status: 'possible', confidence: title * 0.75 + (author ?? 0.5) * 0.25 };
  }
  return { status: 'not_found', confidence: title * 0.75 + (author ?? 0) * 0.25 };
}

export function chooseBestCandidate(
  providerId: string,
  book: BookMetadata,
  candidates: ProviderCandidate[],
): ProviderResult {
  const ranked = candidates
    .map((candidate) => ({ candidate, score: scoreCandidate(book, candidate) }))
    .sort((left, right) => right.score.confidence - left.score.confidence);
  const best = ranked[0];
  if (!best || best.score.status === 'not_found') return { providerId, status: 'not_found' };

  return {
    providerId,
    status: best.score.status,
    url: best.candidate.url,
    matchedTitle: best.candidate.title,
    matchedAuthor: best.candidate.authors.join(', '),
    ...(best.candidate.formats ? { formats: best.candidate.formats } : {}),
    confidence: best.score.confidence,
  };
}
