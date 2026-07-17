# BookFinder PL

[English](./README.md) | **Polski**

BookFinder PL to rozszerzenie Firefox Desktop, które na stronach książek w Lubimy Czytać i Goodreads sprawdza dostępność e-booka lub audiobooka w Legimi, Storytel oraz statycznych źródłach HTML dodanych przez użytkownika.

## Funkcje

- rozpoznawanie stron konkretnych książek na Lubimy Czytać i Goodreads;
- automatyczne wyszukiwanie dopiero po świadomej zgodzie użytkownika;
- rozróżnienie pewnych i możliwych dopasowań;
- bezpośrednie linki do wydań cyfrowych bez parametrów afiliacyjnych;
- własne statyczne źródła HTML z osobnym uprawnieniem do każdej domeny;
- brak telemetrii, reklam, afiliacji i zapisywania historii wyszukiwania;
- polski interfejs i obsługa Firefox Desktop 140 lub nowszego.

## Prywatność

Po udzieleniu zgody rozszerzenie odczytuje z otwartej strony książki tytuł, autora i — jeśli jest dostępny — ISBN. Wyłącznie te metadane książki są przekazywane do włączonych dostawców w celu jednorazowego sprawdzenia dostępności. Rozszerzenie nie wysyła adresu strony źródłowej, danych konta ani innych treści strony.

Szczegóły znajdują się w [polityce prywatności](./PRIVACY.pl.md).

## Uruchomienie lokalne

Wymagane są Node.js oraz pnpm.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Jeśli pnpm nie jest zainstalowany globalnie:

```bash
npx pnpm@11.9.0 install --frozen-lockfile
npx pnpm@11.9.0 dev
```

WXT uruchamia Firefoxa z tymczasowo zainstalowanym rozszerzeniem. Zaakceptuj ekran zgody, a następnie otwórz stronę konkretnej książki w Lubimy Czytać lub Goodreads.

## Weryfikacja

```bash
pnpm verify
pnpm exec web-ext lint --source-dir .output/firefox-mv3
```

Serwisy zewnętrzne mogą zmieniać odpowiedzi API lub strukturę HTML. Przed każdym wydaniem należy ręcznie przetestować aktualną książkę na obu obsługiwanych stronach oraz wyniki obu wbudowanych dostawców.

## Własne źródła HTML

Własne źródło wymaga szablonu wyszukiwania HTTPS oraz selektorów CSS elementu wyniku, tytułu i linku. Selektory autora i ISBN są opcjonalne. Placeholdery `{title}`, `{author}` i `{isbn}` są kodowane w adresie URL.

Parser nie wykonuje JavaScriptu pobranej strony i odrzuca linki prowadzące poza skonfigurowaną domenę. Strony wyświetlające wyniki wyłącznie za pomocą JavaScriptu nie są obsługiwane.

## Budowanie wydania

```bash
pnpm build:firefox
pnpm zip:firefox
```

Paczka rozszerzenia Firefox i odpowiadające jej archiwum źródłowe powstają w katalogu `.output/`.

Instrukcje dla recenzenta Mozilla Add-ons znajdują się w [SOURCE_CODE_REVIEW.md](./SOURCE_CODE_REVIEW.md), a polski tekst listingu w [AMO_LISTING_PL.md](./AMO_LISTING_PL.md).

## Pomoc

Błędy i propozycje funkcji można zgłaszać przez [GitHub Issues](https://github.com/kamil-rusiecki/BookFinder-PL/issues).
