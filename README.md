# QR Studio

Shorten links and turn them into QR codes, styled with your own pattern, colors, caption and frame. Export as PNG or SVG.
The **Make QR code** tab runs entirely in your browser — no server, no tracking, and your link never leaves your device.

A second tab, **Shorten URL**, makes short links like `edtechcorner.com/short/workshop-2026`. That tab, and only that tab,
talks to a small server (see [server/README.md](server/README.md)), because a short link has to be stored somewhere to redirect.

![Sample QR codes made with QR Studio](docs/samples.png)

## Features

- **Live preview** as you type. Adds `https://` when you leave it out; rejects non-web links (`javascript:`, `data:`, `mailto:`…) and links over 1,000 characters.
- **Patterns**: 8 module styles (square, dots, rounded, connected, leaf, diamond, vertical, horizontal), 4 corner-square styles and 4 corner-dot styles.
- **Colors**: solid, linear gradient (any angle) or radial gradient; separate corner colors; transparent background.
- **Caption**: up to 60 characters, above or below the code, 4 fonts with full Vietnamese support, size, weight and color.
- **Logo in the middle**: PNG, JPG, SVG or WebP up to 2 MB, sized 10–30% of the code, on no background, a rounded square or a circle. Modules under the logo are cleared and error correction switches to level H (~30%) automatically. The image is read locally and embedded in the exported files.
- **Frames**: none, square, rounded, label band, speech bubble. Frames with a band default to "SCAN ME" and pick black or white text automatically.
- **Export**: PNG at 512 / 1024 / 2048 / 4096 px wide, SVG with the font embedded, or copy the image to the clipboard. Files are named after the domain, e.g. `qr-example.com.png`.
- **Scannability warnings** for low contrast, inverted colors and very long links. Error correction is level Q (~25%), or H (~30%) with a logo; the quiet zone can't be removed and the logo never covers the corner squares.
- **Interface in English (default) or Vietnamese**, remembered per browser.

### Shorten URL tab

- **Short links on edtechcorner.com**: `edtechcorner.com/short/<your-name>` or a random 7-character name. Names are checked as you type
  (taken, reserved, not allowed) and taken names get suggestions. Accents and spaces are converted (`Hội thảo` → `hoi-thao`).
- **One click to a QR code**: "Make a QR code for this link" opens the QR tab with the short link filled in; links too long for a QR
  get a "Shorten this link" button the other way.
- **Filters**: names that are offensive, illegal under Vietnamese law, political, or that pretend to be a bank or a government agency are
  refused (the word list stays on the server). Destination links are checked against Google Safe Browsing, Cloudflare's family DNS filter,
  gambling-site patterns, other link shorteners and private addresses.
- **Abuse controls**: Cloudflare Turnstile, per-IP and daily limits, a report form, an admin page (`admin.html`) to take links or whole
  domains down, and a daily re-check of every live link.
- **No tracking**: redirects are a single 302; clicks are not counted and visitors are not logged. Links can't be edited or deleted
  by their creator (there are no accounts).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173  (Shorten URL tab: http://localhost:5173/#short)
npm run dev:api    # local short-link API on http://localhost:8787 for the Shorten URL tab (in-memory, admin key: dev-admin)
npm run build      # static site in dist/ (index.html + admin.html) — deploy to any static host
```

## Tests

The tests render real QR codes and decode them again, printing what was read so you can check it yourself.

```bash
npm run verify             # URL cases, 91 designs + 72 logo designs decoded with ZXing, logo/corner-square overlap check
npm run verify -- --png    # also writes sample images to scripts/out/
```

```bash
npm run verify:short       # short-link name filter on 237 sample names + every API endpoint called for real, results printed
```

End-to-end in the browser: run `npm run dev` and open `/scripts/e2e.html` (add `?url=...` to try your own link). It exports PNGs through the app's own code path, embedded fonts included, and decodes each one with ZXing.

`npx tsx scripts/samples.ts` regenerates `docs/samples.png`.

## How it works

QR Studio uses [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) only for the module matrix. Shapes, gradients, frames and captions are drawn as one SVG string (`src/render.ts`); the PNG is that same SVG rasterized on a canvas, so both formats always match. The frame and caption are laid out outside the QR's quiet zone, so they never cover the code.

```
src/url.ts      validate and normalize the link
src/qr.ts       QR matrix (error correction Q, or H with a logo)
src/shapes.ts   SVG paths for module and corner styles
src/layout.ts   layout of code + frame + caption
src/render.ts   design → SVG string
src/logo.ts     logo placement, cleared modules, image file checks
src/checks.ts   contrast / inversion / length warnings
src/fonts.ts    caption fonts + font embedding on export
src/export.ts   PNG/SVG download, clipboard copy
src/i18n.ts     English / Vietnamese strings
src/ui.ts       controls, tabs
src/short/      Shorten URL tab, Turnstile loader, admin page
server/         short-link API (Vercel) — see server/README.md
```

## Project docs (Vietnamese)

The app was built with a use-case-driven workflow. The specification and the latest check of the code against it are in Vietnamese:

- [use-cases.md](use-cases.md) — the spec (source of truth)
- [plan.md](plan.md) — technical plan
- [gap-analysis.md](gap-analysis.md) — code vs. spec, with test evidence

## License

[MIT](LICENSE)
