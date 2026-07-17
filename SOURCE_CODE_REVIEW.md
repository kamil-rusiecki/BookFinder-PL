# Instrukcja odtwarzalnego buildu dla Mozilla Add-ons

## Środowisko

- Node.js 25 lub nowszy
- pnpm 11.9.0
- system z powłoką zgodną z POSIX

Projekt nie pobiera kodu wykonywalnego w czasie działania rozszerzenia. Wszystkie zależności są instalowane z rejestru npm i bundlowane lokalnie przez WXT.

## Build

```bash
pnpm install --frozen-lockfile
pnpm verify
pnpm zip:firefox
```

Wynik dla Firefox Manifest V3 powstaje w `.output/firefox-mv3/`, a archiwum wydania w `.output/`.

## Kontrola manifestu

Wygenerowany `manifest.json` powinien zawierać wyłącznie uprawnienie `storage`, pięć stałych wzorców hostów używanych przez strony i wbudowanych dostawców oraz opcjonalne `https://*/*` dla domen dodawanych świadomie przez użytkownika. Nie powinien zawierać `tabs`, `cookies`, `webRequest` ani `userScripts`.

## Kontrola paczki

```bash
pnpm exec web-ext lint --source-dir .output/firefox-mv3
```

Linter może pokazać dwa rodzaje oczekiwanych ostrzeżeń:

- brak `gecko_android` celowo oznacza dystrybucję wyłącznie dla Firefox Desktop; linter mimo tego porównuje desktopowe `strict_min_version` z obsługą deklaracji danych na Androidzie;
- Preact zawiera ogólną, nieużywaną przez BookFinder PL ścieżkę obsługi `dangerouslySetInnerHTML`. Kod aplikacji nie korzysta z tego API ani nie wstawia pobranej treści HTML do interfejsu. HTML własnych adapterów jest analizowany w odizolowanym dokumencie i służy tylko do odczytu tekstu oraz adresów.
