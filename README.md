# Carmine Potirniche

A single-page portfolio in HTML, CSS, and vanilla JavaScript. Geist typography is self-hosted. There are no third-party requests, analytics, or model calls at runtime.

## Run and deploy

Run `npm run dev` to preview on localhost:4173. Verify with `npm run check`, `npm test`, and browser checks at desktop and phone widths. `npm run build` stages only public files into `dist/`.

The production target is Cloudflare Pages project `carmine-portfolio`, with `carminepotirniche.com` and `www.carminepotirniche.com` as custom domains. Cloudflare builds and deploys `main` through the connected GitHub installation. Deploy `dist/` with Wrangler for a manual release. The www address redirects to the apex through a Cloudflare Single Redirect rule that preserves paths and query strings. `_redirects` handles the legacy page URLs. The site needs no Node server or VPS in production. The local Node server remains for preview and verification.

## Content and design

The first screen pairs a concise first-person introduction and résumé download with real product pixels from Umbratic (theme-matched in light and dark) and a preview of Relua. Below the intro, Umbratic leads with an interactive SVG/DOM illustration where visitors pick 1 to 8 parallel workers, watch model names mask inside the blind reviewer gate, see one lane travel back for a fix, and watch each approved task land as its own commit on the project branch. Relua uses an asymmetric two-column layout with sticky media, followed by Crytica Security experience, a brief UpDrafted entry, a short "How I work" section, and contact links. Engineering notes for Umbratic and Relua sit directly on the page as two concise prose blocks per product.

The visual system shares the warm neutral light palette (`#f7f7f5` page, `#1d1d1b` ink), charcoal dark mode (`#161618` page, `#1f1f22` surface, `#ececea` text), tight self-hosted Geist headings, aligned section rules, and a single restrained blue accent (`#1b5eb0` light / `#7db9f2` dark) of the Umbratic and Relua sites. It follows system light and dark themes automatically, avoids glass effects, decorative eyebrows, and badge walls, and respects `prefers-reduced-motion`, `prefers-contrast`, and the strict Content-Security-Policy in `_headers`.

The interactive illustration supports Play/Pause, Step, Restart, and 1 to 8 worker selection by mouse and keyboard, pauses automatically off screen, steps without travel under reduced motion, and renders a finished 3-worker still without JavaScript. Screenshots open in a keyboard-accessible lightbox with arrow navigation, Escape, and focus return, and fall back to ordinary image links without JavaScript.

The header and 404 page use the C-hexagon mark at `assets/mark.svg` (`fill="currentColor"`), paired with `assets/favicon.svg`, `assets/favicon-32.png`, and `assets/apple-touch-icon.png`. `npm run build` copies only referenced images into `dist/assets/images/`.

## Resume

`resume/content.json` holds the text; `resume/template.tex` holds the layout and contacts. `resume/Carmine-Potirniche-Resume.tex` is the complete generated LaTeX document. The final November 10, 2026 revision keeps the original single-column structure, margins, list spacing, and section order, with Helvetica-style typography, 10.5-point body text, bold headings, and a two-line contact header including the portfolio URL. Experience lists Crytica (supplied wording unchanged) and Relua (formerly GamePack), which shipped its v0.1.0 public beta on November 22, 2026. Projects list Umbratic with three bullets and UpDrafted with one. The homepage refines the existing silver design, emphasizes systems architecture, and presents the supplied Crytica security and delivery results.

`python tools/render-resume.py --engine PATH` rebuilds the source, verifies one US Letter page, extractable text, and no LaTeX overflow, and refreshes the portfolio PDF download. It needs `pypdf` and Tectonic or pdfLaTeX. Render the build PDF with Poppler for visual inspection. The current source, content data, and download are synchronized.

Project descriptions were checked against implementation files and release workflows. Relua's October 2026 start is supported by its first repository commits; Umbratic and UpDrafted dates and degree details remain supplied information. Historical Umbratic benchmark claims were replaced with current implementation evidence. See `resume/sources.md` for reviewed files, research, and validation scope.

## Assets

- Active Umbratic screenshots are current optimized WebP captures copied from `UmbraticWebsite/assets/shots/`: `umbratic-demo-light.webp` (2560 × 1520, workspace) and `umbratic-review-light.webp` / `umbratic-review-dark.webp` (1744 × 1440, theme-aware blind review thread). Earlier `umbratic-*.jpg` captures remain unreferenced historical assets.
- `relua-review.jpg` is `ReluaWebsite/site/assets/review-nature-light.jpg`, a genuine macOS window capture taken November 19, 2026 from a seeded throwaway library, resized to 2000 × 1200. It shows Pexels coastal footage (free under the Pexels license), arrow and ellipse drawings, an illustrative comment and reply, and the filmstrip timeline. The older `gamepack-review.png` is no longer referenced.
- UpDrafted screenshots show real components and styles in an isolated harness with fictional recruiting accounts. API, authentication, and subscription responses are fixtures; no live messages or database writes were used.
- Infernal screenshots are native captures from `Infernal-Windows-v0.1.0-2026-09-21`, showing Maelstrom in the shooting range.
- `hero-metal.jpg` and its mobile variant were generated for the earlier hero revision. They are no longer referenced by the page; the current hero shows the authentic product capture directly.
- `social-card.png` (1200 × 630) is rendered by `tools/create-social.mjs` using headless Chromium, self-hosted Geist, `assets/mark.svg`, and `assets/images/umbratic-demo-light.webp`.
- The mark (`assets/mark.svg`) and icon set (`assets/favicon.svg`, `assets/favicon-32.png`, `assets/apple-touch-icon.png`) are the final C-hexagon brand assets, used on both the portfolio and 404 page.

Original screenshot bytes are preserved. CSS crops and frames images for layout. Geist 1.7.2 and its license are in `assets/fonts/`. GSAP 3.15.0 and ScrollTrigger are in `assets/vendor/` with their license headers. To refresh vendor files, run `npm ci --legacy-peer-deps --ignore-scripts` and copy the corresponding package files; Next.js peer dependencies are unnecessary for this vanilla site.

## Checks

`npm run check` verifies page structure, references, accessibility IDs, and resume files. `npm test` verifies production proxy reachability, public downloads, and source-file exclusion. Browser review covers desktop and phone layouts, project controls, image navigation, focus return, and horizontal overflow. Local review captures can be stored in ignored `.local/review/`.

The November 10 resume compiles to one Letter page with no overflow. PDF text extraction and a rendered page were reviewed. Earlier measurements and revisions remain dated in `resume/sources.md`; they are historical evidence rather than results for the current site. Publication uses the existing GitHub-to-Cloudflare Pages deployment workflow.
