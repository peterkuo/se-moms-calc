# SE Moms & Enskild Firma

An offline-first Swedish VAT (Moms: 25%, 12%, 6%, 0%) and sole-trader (*Enskild Firma*) tax reserve estimator built for phones, tablets, and desktops.

## What it calculates

- **Moms split (Exkl. ↔ Inkl. moms)**: Exact integer-*öre* calculations for 25% standard, 12% restaurant/hotel, 6% books/culture/transport/food, and 0% exempt rates (`net + moms === total` with zero rounding drift).
- **Enskild Firma tax reserve (*NE-bilaga*)**: Estimates the 25% *Schablonavdrag*, 28.97% *Egenavgifter* (or 10.21% reduced pensioner rate), municipal tax (*Kommunalskatt*, 29%–35%), and 20% state income tax (*Statlig inkomstskatt*) above the 2026 *skiktgräns* (643,000 SEK).
- **Annual threshold checks**: Tracks the 120,000 SEK *Momsbefrielse* turnover threshold and 643,000 SEK state tax bracket.
- **A4 print & clipboard summary**: Print a clean A4 estimate from any screen tab or copy a plain-text breakdown.
- **100% local & private**: Runs completely in your browser with zero uploads or external dependencies.

> **Disclaimer**: For local estimation reference only — not formal tax or legal advice. Based on Skatteverket 2025–2026 rules.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. An installed app keeps a separate copy and updates only when you choose **? → Check for updates and install**.

With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone `offline.html` copy that works without internet.

Supports **Svenska (`sv`)** and **English (`en`)** in Beta (automatically falling back to `en` for other languages). Language selection is available inside **?**.

## Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written under the pen name TaiOne.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
