# CLAUDE.md – Super Verticale Website

Static website for **superverticale.com** (trail running event "Super Verticale", Petzen). Plain HTML/CSS/JS: no build step, no dependencies, no framework. Site copy is English; README/docs are German.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | The complete website (single implementation). Loads `css/variables → base → components → sections → responsive` and `js/main.js` (ES modules) |
| `js/site-config.js` | **Central config:** `SITE_MODE` (`'mystery'`/`'live'`), `PREVIEW_PASSWORD_SHA256`, `BREVO_SIGNUP_ENDPOINT` |
| `js/entry.js` | Redirects `/` to `mystery.html` in mystery mode |
| `mystery.html` + `js/mystery.js` + `css/mystery.css` | Public landing page with newsletter signup |
| `confirmed.html` | Landing page after double-opt-in confirmation (Brevo redirects here) |
| `test/index.html` + `js/preview-gate.js` | Password-gated preview of the full site at `/test/` (iframe) |
| `dashboard.html` | Password-gated (hash in the file) |
| `js/route-chart.js`, `assets/route/` | Interactive route + elevation profile (workflow: `ROUTE_WORKFLOW.md`) |
| `js/altimeter.js` | Scroll altimeter at the right edge (`.altimeter` in `index.html`): fills while scrolling, counts up to `data-total` (1074 m). Easter egg at the page end: summit flag with the visitor’s scroll time (shows once, 4 s) |
| `js/tickets.js` | Loaded on every page with a ticket link: hands the visitor’s source (`?from=ig-bio`) on to Luma as `utm_source` and reports ticket clicks to `/go/ticket`. `/go/*` and `/run/*` belong to the Worker `sv-links` (repo `insights`, folder `links/`), not to this repo |
| `404.html` | “Off course” page; also sends `/go/…` and `/run/…` on to their target if the link Worker is down |
| `legal-notice.html` | Legal notice |

## Old versions

No archive folders in the repo: everything here is served publicly by GitHub Pages. Old pages and assets live in git history (tag `archive/pre-cleanup-2026-12-04`). Delete unused files instead of parking them in a folder.

## Design principles

- **Always the same CI:** use only the tokens in `css/variables.css` (colors `--bg`, `--lime`, …; fonts `--display` (main site: Arial Narrow/Arial until the headline font is decided; mystery/gate/confirmed keep TT Chocolates via `css/mystery.css`), `--mono` = JetBrains Mono). Add new tokens there instead of hard-coding values. Match the look of existing sections.
- **Mobile first, but fluid:** must look good on every device (phone, tablet, desktop). Prefer fluid sizing (`clamp()`, `min()`, flex/grid) over fixed pixels; respect iOS safe areas. Check every change at narrow and wide viewports.
- Section styles live in `css/sections.css`, breakpoints in `css/responsive.css`.
- **Performance:** background videos get `muted loop playsinline` plus `data-autoplay-video` (playback handled by `js/media.js`: plays only while visible, respects reduced motion). Only the hero video autoplays; videos further down use `preload="none"` and load one screen ahead. No audio tracks in background videos. Keep SVGs lean: remove clipped/hidden layers from Illustrator/PowerPoint exports.

## External services

- **Newsletter:** form (`mystery.html`) → Cloudflare Worker `superverticale-newsletter` (URL in `site-config.js`) → Brevo double opt-in → `confirmed.html`. Worker code and secrets are **not** in this repo.
- **Instagram feed:** Feedsnap widget in the Culture section of `index.html` (`<feedsnap-feed feed-id="HrggbDM6">`, script `feedsnap.app/widget/feed.js`, styling in `css/sections.css`).
- **Analytics:** Cloudflare Web Analytics is managed outside the repo – don't add a tracking script.
- **Hosting:** GitHub Pages from `main`, folder `/` (root), custom domain via `CNAME`. DNS at Cloudflare: the website records (four A records + `www`) are **Proxied** (orange cloud), so traffic passes through Cloudflare; mail/Brevo/TXT records are DNS only. Email at Zoho.

## Preview locally

VS Code + **Live Server** extension → right-click `index.html` → "Open with Live Server". Or `python3 -m http.server 8000`. Never open files by double-click (root paths like `/js/...` and `fetch()` need HTTP).
In mystery mode `/` redirects to `mystery.html` – open `/index.html` directly to see the full site.

## Git & deploy

- **Never push to `main`.** Work on a feature branch and open a pull request; Mow reviews and merges.
- Merging to `main` = live on GitHub Pages within ~1–2 min.
- **PR previews:** Cloudflare Pages (project `website`) deploys every PR branch to `<branch>.website-al4.pages.dev` and links it in the PR. On `*.pages.dev`, `/` shows the full site (`js/entry.js`). Newsletter signup does not work there (Worker CORS allows only superverticale.com). Point Mow to the preview link instead of screenshots.

## Rules

- **No secrets in the repo** (it's public): no Brevo API key, no plain-text passwords (SHA-256 hashes only), no Instagram credentials.
- **Don't touch DNS (Cloudflare) or Zoho** – no changes to MX/SPF/DKIM/A records unless explicitly asked.
- Don't change or delete `CNAME`.
- Only set `SITE_MODE` to `'live'` when explicitly asked (that is the launch).
- Keep paths root-relative (`/css/...`, `/js/...`) so both `/` and `/test/` work.
- After changes to `mystery.html`, `js/mystery.js`, `confirmed.html` or `BREVO_SIGNUP_ENDPOINT`: ask Mow to test the newsletter flow with a real address (sign up → email → confirm → `confirmed.html`).
- **Keep the setup doc current:** after any technical change (new service, endpoint, config, page structure) update the Google Doc "04122026_Technische_SetupDoku" (ID `12NC7ZIBcOTzXiDGl6n8kq8M-n2orp5PzhcUMNZLWK3M`), or remind Mow to.

## Further reading

`README.md` (overview), `MYSTERY_LAUNCH.md` (routing, gate, Brevo), `ROUTE_WORKFLOW.md` (new routes from GPX).
