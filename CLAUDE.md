# CLAUDE.md – Super Verticale Website

Statische Website für **superverticale.com** (Trailrunning-Event „Super Verticale", Petzen). Reines HTML/CSS/JS, kein Build-Schritt, keine Abhängigkeiten, kein Framework. Seitentexte auf Englisch, Doku und Commits auf Deutsch.

## Struktur

| Pfad | Zweck |
| --- | --- |
| `index.html` | Die komplette Website (einzige Implementierung). Lädt `css/variables → base → components → sections → responsive` und `js/main.js` (ES-Module) |
| `js/site-config.js` | **Zentrale Konfiguration:** `SITE_MODE` (`'mystery'`/`'live'`), `PREVIEW_PASSWORD_SHA256`, `BREVO_SIGNUP_ENDPOINT` |
| `js/entry.js` | Leitet `/` im Mystery-Modus auf `mystery.html` um |
| `mystery.html` + `js/mystery.js` + `css/mystery.css` | Öffentliche Landingpage mit Newsletter-Formular |
| `confirmed.html` | Zielseite nach Double-Opt-in-Bestätigung (Brevo leitet hierher) |
| `test/index.html` + `js/preview-gate.js` | Passwort-Vorschau der Vollseite unter `/test/` (iframe) |
| `event.html`, `dashboard.html` | Passwortgeschützt (Hash in `js/event.js` bzw. in der Datei) |
| `js/route-chart.js`, `assets/route/` | Interaktive Route + Höhenprofil (Ablauf: `ROUTE_WORKFLOW.md`) |
| `legal-notice.html` | Impressum |
| `alternative/`, `backup/`, `canva_code.html` | Alte Varianten/Stände – nicht bearbeiten, nicht verlinken |

Design-Tokens (Farben, Fonts) stehen in `css/variables.css`; neue Farben dort anlegen statt hart kodieren. Abschnitts-Styles in `css/sections.css`, Breakpoints in `css/responsive.css`.

## Externe Dienste

- **Newsletter:** Formular (`mystery.html`) → Cloudflare Worker `superverticale-newsletter` (URL in `site-config.js`) → Brevo Double-Opt-in → `confirmed.html`. Worker-Code und Secrets liegen **nicht** im Repo.
- **Instagram-Feed:** Feedsnap-Widget in der Culture-Sektion von `index.html` (`<feedsnap-feed feed-id="HrggbDM6">`, Script `feedsnap.app/widget/feed.js`, Styling in `css/sections.css`).
- **Hosting:** GitHub Pages, Branch `main`, Ordner `/` (root), Custom Domain via `CNAME`. DNS bei Cloudflare (DNS only), E-Mail bei Zoho.

## Lokal ansehen

VS Code + Extension **Live Server** → Rechtsklick auf `index.html` → „Open with Live Server". Alternativ `python3 -m http.server 8000`. Nie per Doppelklick öffnen (Root-Pfade wie `/js/...` und `fetch()` brauchen HTTP).
Hinweis: Im Mystery-Modus leitet `/` auf `mystery.html` um – die Vollseite lokal direkt über `/index.html` aufrufen.

## Deploy

Merge/Push auf `main` = live (GitHub Pages, ca. 1–2 Min.). Arbeit auf Feature-Branches, Merge per Pull Request durch Mow.

## Regeln

- **Keine Secrets ins Repo** (öffentlich!): kein Brevo-API-Key, keine Passwörter im Klartext (nur SHA-256-Hashes), keine Instagram-Zugangsdaten.
- **DNS (Cloudflare) und Zoho nicht anfassen** – keine Änderungen an MX/SPF/DKIM/A-Records vorschlagen oder durchführen ohne ausdrückliche Anweisung.
- `CNAME` nicht ändern oder löschen.
- Nach Änderungen an `mystery.html`, `js/mystery.js`, `confirmed.html` oder `BREVO_SIGNUP_ENDPOINT`: Mow bitten, den Newsletter-Ablauf mit echter Adresse zu testen (Anmelden → Mail → Bestätigen → `confirmed.html`).
- `SITE_MODE` nur auf ausdrückliche Anweisung auf `'live'` setzen (das ist der Launch).
- Pfade root-relativ halten (`/css/...`, `/js/...`), damit `/` und `/test/` funktionieren.
- Mobile zuerst mitdenken: jede Änderung auch auf schmalem Viewport prüfen (iOS Safe Area beachten).
- **Setup-Doku aktuell halten:** Bei jeder technischen Änderung (neuer Dienst, Endpunkt, Konfig, Seitenstruktur) die Google-Doc-Doku „04122026_Technische_SetupDoku" (ID `12NC7ZIBcOTzXiDGl6n8kq8M-n2orp5PzhcUMNZLWK3M`) aktualisieren oder Mow darauf hinweisen.

## Weiterführend

`README.md` (Überblick), `MYSTERY_LAUNCH.md` (Routing, Gate, Brevo), `ROUTE_WORKFLOW.md` (neue Routen aus GPX).
