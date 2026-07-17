# BookFinder PL

BookFinder PL to rozszerzenie Firefox Desktop, które na stronach książek w Lubimy Czytać i Goodreads sprawdza dostępność e-booka lub audiobooka w Legimi, Storytel oraz statycznych źródłach HTML dodanych przez użytkownika.

## Funkcje wersji 0.1.0

- rozpoznawanie książek na Lubimy Czytać i Goodreads;
- automatyczne wyszukiwanie po świadomej zgodzie użytkownika;
- pewne i możliwe dopasowania zamiast bezwarunkowego używania pierwszego wyniku;
- bezpośrednie linki do wydań cyfrowych w Legimi i polskim katalogu Storytel;
- własne adaptery HTML z osobnym uprawnieniem do każdej domeny;
- brak telemetrii, reklam, afiliacji i zapisywania historii wyszukiwania;
- polski interfejs i Firefox Desktop 140 lub nowszy.

## Uruchomienie

Wymagane są Node.js oraz pnpm.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Jeśli `pnpm` nie jest zainstalowany globalnie, użyj tych samych poleceń przez `npx`:

```bash
npx pnpm@11.9.0 install --frozen-lockfile
npx pnpm@11.9.0 dev
```

W trybie deweloperskim WXT uruchamia Firefoxa z tymczasowo zainstalowanym rozszerzeniem. Po pierwszym uruchomieniu zaakceptuj ekran zgody, a następnie otwórz stronę konkretnej książki w Lubimy Czytać lub Goodreads.

## Weryfikacja

```bash
pnpm verify
pnpm exec web-ext lint --source-dir .output/firefox-mv3
```

Serwisy zewnętrzne mogą zmieniać odpowiedzi API lub strukturę HTML. Przed każdym wydaniem należy wykonać ręczny test po jednym rzeczywistym tytule na obu stronach źródłowych i u obu wbudowanych dostawców.

## Własny adapter

Adapter wymaga szablonu wyszukiwania HTTPS oraz selektorów CSS elementu wyniku, tytułu i linku. Opcjonalnie może odczytać autora i ISBN. Placeholdery `{title}`, `{author}` i `{isbn}` są kodowane jako parametry URL. Parser nie wykonuje JavaScriptu pobranej strony i odrzuca linki prowadzące poza skonfigurowaną domenę.

## Budowanie wydania

```bash
pnpm build:firefox
pnpm zip:firefox
pnpm zip:sources
```

Instrukcje dla recenzenta AMO znajdują się w [SOURCE_CODE_REVIEW.md](./SOURCE_CODE_REVIEW.md), a zasady przetwarzania danych w [PRIVACY.md](./PRIVACY.md).
