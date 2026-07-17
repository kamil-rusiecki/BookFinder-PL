# BookFinder PL

**English** | [Polski](./README.pl.md)

BookFinder PL is a Firefox Desktop extension that checks whether a book viewed on Lubimy Czytać or Goodreads is available as an e-book or audiobook from Legimi, Storytel, or a custom static HTML source configured by the user.

## Features

- recognizes individual book pages on Lubimy Czytać and Goodreads;
- starts automatic searches only after informed user consent;
- distinguishes confident matches from possible matches;
- links directly to digital editions without affiliate parameters;
- supports custom static HTML providers with per-domain permissions;
- does not use telemetry, advertising, affiliate links, or search history;
- provides a Polish user interface and supports Firefox Desktop 140 or later.

## Privacy

After consent, the extension reads the title, author, and ISBN, when available, from the open book page. It sends only these book metadata to enabled providers for a one-time availability search. It does not send the source page URL, account information, or unrelated page content.

See the [privacy policy](./PRIVACY.md) for full details.

## Local development

Node.js and pnpm are required.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

If pnpm is not installed globally:

```bash
npx pnpm@11.9.0 install --frozen-lockfile
npx pnpm@11.9.0 dev
```

WXT opens Firefox with the extension installed temporarily. Accept the consent screen and open an individual book page on Lubimy Czytać or Goodreads.

## Verification

```bash
pnpm verify
pnpm exec web-ext lint --source-dir .output/firefox-mv3
```

External websites can change their APIs or HTML structure. Before each release, manually test one current book on both supported source websites and verify results from both built-in providers.

## Custom HTML providers

A custom provider requires an HTTPS search URL template and CSS selectors for the result item, title, and link. Author and ISBN selectors are optional. The `{title}`, `{author}`, and `{isbn}` placeholders are URL-encoded.

The parser does not execute JavaScript from downloaded pages and rejects result links that lead outside the configured provider domain. Websites that render results exclusively with JavaScript are not supported.

## Release build

```bash
pnpm build:firefox
pnpm zip:firefox
```

The Firefox extension package and matching source archive are created in `.output/`.

Instructions for Mozilla Add-ons reviewers are available in [SOURCE_CODE_REVIEW.md](./SOURCE_CODE_REVIEW.md). The Polish AMO listing copy is in [AMO_LISTING_PL.md](./AMO_LISTING_PL.md).

## Support

Use [GitHub Issues](https://github.com/kamil-rusiecki/BookFinder-PL/issues) to report bugs or request features.
