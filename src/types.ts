export type SourceSite = 'lubimyczytac' | 'goodreads';

export interface BookMetadata {
  title: string;
  authors: string[];
  isbn?: string;
  sourceSite: SourceSite;
}

export type BookFormat = 'ebook' | 'audiobook';

export type ProviderStatus =
  | 'loading'
  | 'found'
  | 'possible'
  | 'not_found'
  | 'error'
  | 'permission_required';

export interface ProviderResult {
  providerId: string;
  status: ProviderStatus;
  url?: string;
  matchedTitle?: string;
  matchedAuthor?: string;
  formats?: BookFormat[];
  confidence?: number;
  errorCode?: string;
}

export interface CustomProviderSelectors {
  item: string;
  title: string;
  link: string;
  author?: string;
  isbn?: string;
}

export interface CustomProvider {
  id: string;
  name: string;
  enabled: boolean;
  searchUrlTemplate: string;
  selectors: CustomProviderSelectors;
}

export interface BookFinderSettings {
  schemaVersion: 1;
  consentGranted: boolean;
  builtInProviders: {
    legimi: boolean;
    storytel: boolean;
  };
  customProviders: CustomProvider[];
}

export interface DisplayProvider {
  id: string;
  name: string;
}

export interface SearchResponse {
  consentRequired: boolean;
  results: ProviderResult[];
}

export interface TestBookInput {
  title: string;
  author?: string;
  isbn?: string;
}

export type RuntimeMessage =
  | { type: 'SEARCH_BOOK'; book: BookMetadata }
  | { type: 'OPEN_ONBOARDING' }
  | { type: 'TEST_CUSTOM_PROVIDER'; provider: CustomProvider; book: TestBookInput };

export interface ProviderCandidate {
  title: string;
  authors: string[];
  url: string;
  isbn?: string;
  formats?: BookFormat[];
}
