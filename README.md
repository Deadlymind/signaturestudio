# SignatureStudio

**Live site: [signaturestudio.deadlymind.com](https://signaturestudio.deadlymind.com)**

A free, browser-only professional email signature generator for individuals, freelancers and businesses.

- 10 templates (corporate, minimalist, modern) with live preview
- Name, title, department, pronouns, company, email, phone, mobile, website, address
- Profile photo and company logo (hosted https URLs)
- 14 social networks with 5 icon styles, reorderable
- WhatsApp click-to-chat, CTA button, meeting booking button, promotional banner, confidentiality disclaimer
- Accent / text colours, email-safe fonts, font & name size, photo size & shape, logo width, alignment, spacing
- Light/dark background preview, desktop/mobile width, HTML source view
- Copy rendered rich HTML, copy HTML source, download `.html`
- Autosave, multiple saved signatures, JSON export/import — all in `localStorage`
- Installation guides for Gmail, Outlook, Apple Mail and Thunderbird
- SEO landing page with FAQ (JSON-LD), sitemap, robots and Open Graph image

No backend, no database, no authentication, no paid APIs.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and the new one. The button in the header changes between them, and a cookie remembers the choice. This branch holds the classic design; the new one is in the branch [`new-design`](https://github.com/Deadlymind/signaturestudio/tree/new-design). `.github/workflows/publish.yml` builds both and publishes them together, and `src/design/` explains how the change works.

## Tech stack

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 · shadcn/ui (Radix) · Lucide icons · next-themes · sonner

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script              | What it does                                |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Development server                          |
| `npm run lint`      | ESLint (Next.js core-web-vitals + TS rules) |
| `npm run typecheck` | `tsc --noEmit`                              |
| `npm run build`     | Production build (all routes are static)    |
| `npm run check`     | lint + typecheck + build                    |
| `npm start`         | Serve the production build                  |

## Project structure

```
src/
  app/
    page.tsx              Landing page (SEO, features, gallery, FAQ + JSON-LD)
    editor/page.tsx       Editor route (client-only editor, loaded with ssr:false)
    guides/page.tsx       Installation guides + compatibility table
    sitemap.ts, robots.ts, opengraph-image.tsx
  components/
    editor/               Editor shell, store (context), panels, preview, saved menu
    landing/              Hero live demo
    signature-frame.tsx   Sandboxed, auto-sizing iframe preview
    template-card.tsx     Template thumbnail
    install-guide.tsx     Client-by-client instructions
    ui/                   shadcn/ui components
  lib/signature/
    types.ts              SignatureConfig model
    constants.ts          Templates, networks, fonts, icon CDN
    defaults.ts           Default config + normalizeConfig (validates untrusted JSON)
    render.ts             The HTML engine — all 10 templates
    validate.ts           Compatibility checks (https, SVG/WebP, base64, Gmail 10k limit…)
    export.ts             Clipboard (rich + source), downloads, JSON import/export
    storage.ts            localStorage persistence
```

## How the signature HTML is generated

`src/lib/signature/render.ts` is a pure function (`renderSignature(config) → string`) that follows email-developer rules:

- **Tables only** for layout (`role="presentation"`, `cellpadding/cellspacing/border="0"`), never flexbox/grid/floats.
- **Inline CSS only** — no `<style>`, no classes, no web fonts, no JavaScript.
- `font-family` is repeated on every text node because Outlook does not inherit it into tables.
- Alignment uses the HTML `align` attribute (aligns text *and* images/nested tables in every client).
- Images: absolute `http(s)` URLs only, with `width`/`height` attributes, `display:block`, `border:0` and `alt` text.
- Social and contact icons are PNGs from the public icons8 CDN (`img.icons8.com`) — SVG is blocked by Gmail/Outlook.
- Buttons are "bulletproof": a `bgcolor` table cell with padding, not a styled link.
- **All user text is HTML-escaped**, and every URL is scheme-checked (`javascript:`, `data:`, `file:` are dropped).
- Output is compact to stay below Gmail's 10,000-character limit; the editor shows a live size meter.

The exported HTML is fully self-contained and works without this application.

### Copy to clipboard

`copyRichHtml` first tries `navigator.clipboard.write` with `text/html` + `text/plain`. If the browser refuses (older browsers, permissions, non-secure contexts) it falls back to rendering the signature into an off-screen `contenteditable` element, selecting it, and running `document.execCommand("copy")`. If both fail, the user is told to use **Download HTML**.

## Known limitations

- Email clients render HTML differently. Outlook for Windows ignores `border-radius` (square photos/buttons); some mobile apps simplify styles. This is explained in the app and the guides.
- Images must be hosted by the user. The app deliberately does not upload anything.
- Social icons depend on the public icons8 CDN. To self-host, replace the `iconUrl()` function in `src/lib/signature/constants.ts` with your own PNG URLs.
- Sample photo/logo/banner URLs in the default config use `randomuser.me` and `placehold.co` for demonstration only.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for hosting instructions.
