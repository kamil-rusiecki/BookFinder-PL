# Reproducible build instructions for Mozilla Add-ons

## Environment

- Node.js 24.14.0 or later
- pnpm 11.9.0
- a system with a POSIX-compatible shell

The extension does not download executable code at runtime. All dependencies are installed from the npm registry and bundled locally by WXT.

## Build

```bash
pnpm install --frozen-lockfile
pnpm verify
pnpm zip:firefox
```

The Firefox Manifest V3 build is created in `.output/firefox-mv3/`. WXT creates both the extension archive and the matching source archive in `.output/`.

## Manifest review

The generated `manifest.json` should contain only the `storage` permission, five fixed host patterns used by supported book pages and built-in providers, and the optional `https://*/*` pattern for domains explicitly configured by the user. It should not contain `tabs`, `cookies`, `webRequest`, or `userScripts`.

The extension targets Firefox Desktop 140 or later and declares the transmitted `websiteContent` and `searchTerms` data categories using Firefox's built-in data collection consent mechanism.

## Package validation

```bash
pnpm exec web-ext lint --source-dir .output/firefox-mv3
```

The linter may report two expected warning categories:

- `gecko_android` is intentionally omitted because BookFinder PL targets Firefox Desktop only. The linter can still compare the desktop `strict_min_version` with Android support for the built-in data collection declaration.
- Preact contains a generic `dangerouslySetInnerHTML` handling path that BookFinder PL does not use. Application code does not insert downloaded HTML into the interface. Custom provider HTML is parsed in an isolated document and used only to read text and URLs.

## Manual review

No account is required.

1. Install the extension and accept the data transmission consent.
2. Open an individual book page on Lubimy Czytać or Goodreads.
3. Confirm that the “Dostępność cyfrowa” panel appears.
4. Verify the Legimi and Storytel result states and direct links.
5. Open the extension settings to test a custom static HTML provider.

Example pages:

- `https://lubimyczytac.pl/ksiazka/5230343/projekt-hail-mary`
- `https://www.goodreads.com/book/show/54493401-project-hail-mary`
