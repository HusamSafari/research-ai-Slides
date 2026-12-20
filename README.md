# Slides — static presentation platform

Slides is a reusable, fully static presentation platform built on [Reveal.js](https://revealjs.com).
No backend, no database, no server: plain HTML, CSS and JavaScript hosted on Cloudflare Pages.
GitHub is the source of truth for every presentation.

- **Library** (`/`) — every presentation with title, thumbnail, description, slide count, grouped by subject and filterable by category.
- **Player** (`/decks/<slug>/`) — 16:9 Reveal.js player, Arabic RTL and English LTR, keyboard/touch navigation, contents panel with thumbnails, overview mode, direct links to slides (`#/slide-id`), speaker notes and presenter mode, transitions, PDF export (one slide per page), offline single-file HTML download.
- **Editor** (`/editor.html?deck=<slug>`) — add, edit, duplicate, delete and rearrange slides (buttons or drag and drop), 18 templates, themes, undo/redo, local drafts, JSON import/export, “Publish to GitHub” helper. No credentials or tokens in the code.

## Repository layout

```
index.html              library homepage
present.html            generic player (?deck=<slug> or ?draft=<slug>)
editor.html             browser editor
decks/registry.json     generated list of decks shown in the library
decks/<slug>/deck.json  one presentation (all content lives here)
decks/<slug>/img/       its images
decks/<slug>/index.html generated player page → URL /decks/<slug>/
assets/js/render.js     templates: deck.json → HTML (shared by player, editor, export)
assets/js/player.js     Reveal.js player + toolbar
assets/js/editor.js     editor
assets/js/export.js     offline single-file export
assets/css/slides.css   slide layout + default "ornev" theme (ORNEV design tokens)
assets/css/themes.css   other themes (midnight, minimal)
assets/vendor/reveal/   Reveal.js 5.2.1 (MIT), vendored so offline works
assets/fonts/           IBM Plex Sans Arabic (OFL), self-hosted
tools/slides.mjs          CLI: new deck, sync registry, validate
tests/e2e.py            end-to-end checks (Playwright)
```

## Add a presentation

**Option A — command line**

```bash
node tools/slides.mjs new my-talk --title "My talk" --lang en     # or --lang ar
# edit decks/my-talk/deck.json (or open /editor.html?deck=my-talk)
node tools/slides.mjs sync        # refresh registry + player page (Cloudflare also runs this)
git add decks/my-talk decks/registry.json && git commit -m "Add my-talk" && git push
```

**Option B — browser only**

1. Open the site → **New presentation** (or **Edit** on an existing one).
2. Build the slides. Work is saved automatically as a local draft in your browser.
3. **Publish to GitHub** → copy the JSON → the dialog opens the right file on GitHub
   (`decks/<slug>/deck.json`) → paste → **Commit changes**.
4. For a new deck, upload any images to `decks/<slug>/img/` on GitHub and use `img/<file>` in the editor.
5. Cloudflare Pages rebuilds automatically; the deck appears in the library.

## Update a presentation

Edit `decks/<slug>/deck.json` (by hand, or in the editor and publish as above) and push to `main`.
Every push to `main` deploys to production; every other branch / pull request gets a preview URL.

## deck.json

```jsonc
{
  "slug": "my-talk",              // folder name and URL
  "title": "My talk",
  "description": "One line for the library card",
  "subject": "Group heading in the library",
  "category": "Filter chip in the library",
  "lang": "en", "dir": "ltr",     // "ar" + "rtl" for Arabic
  "theme": "ornev",               // ornev | midnight | minimal
  "transition": "slide",          // slide | fade | convex | concave | zoom | none
  "footer": "Running footer text", // optional, with automatic page numbers
  "visibility": "public",         // "hidden" keeps it out of the library (URL still works)
  "order": 10,                    // optional sort order in the library
  "slides": [
    { "id": "cover", "template": "cover", "tone": "beige", "title": "…", "notes": "speaker notes" }
  ]
}
```

Every slide has `id` (used in links), `template`, optional `tone`
(`blue`, `purple`, `green`, `peach`, `beige`, `dark`), `transition`, `notes` and `flags`
(review notes shown only in the review panel: `[{ "type": "conflict|check|typo|privacy", "text": "…" }]`).
Text fields accept `**bold**`, `*italic*`, `` `code` `` and line breaks.

| Template | Use for | Main fields |
|---|---|---|
| `cover` | title slide | eyebrow, title, subtitle, presenter, meta[], image, logo |
| `section` | divider | number, title, subtitle, image |
| `agenda` | clickable map | groups[{label, title, to, items[{text, to}]}], hint |
| `bullets` | key points | lead, items[ "text" or {term, text} ], image, imageSide |
| `cards` | ideas, KPIs, glossary | cards[{title, text, icon, label, items[]}], layout grid/list, columns, compact, feature, image |
| `rows` | steps, Q&A | rows[{label, text}] |
| `columns` | A vs B vs C | columns[{title, subtitle, body, example}], summary |
| `procon` | pros / cons | pros{title, items[]}, cons{title, items[]}, note |
| `table` | tables | headers[], rows[[]], highlight (column #) |
| `stats` | big numbers | stats[{value, label}], cards[], box{title, text} |
| `chart` | bar chart | bars[{label, value, max, display}], caption |
| `timeline` | dates | items[{when, text}] |
| `flow` | process diagram | steps[{label, title, text}] |
| `split` | list + image/aside | items[{title, text}], image, imageSide, aside{title, items[]} |
| `image` | picture(s) | image, caption, or images[{src, alt, caption}] |
| `references` | citations | items[{label, text}] |
| `sources` | image credits | items[{url, source, thumb}] |
| `thanks` | closing | title, subtitle |

All templates also accept `kicker`, `title`, `intro`, `callout` and `next` (footer line).
Icons for cards: `bolt check alert brain signal robot chart file boxes ship calc cloud server shield link clock barcode globe users target arrow`.

## Player shortcuts

`→ ←` navigate (reversed automatically for RTL) · `Esc`/`O` overview · `F` full screen · `S` presenter mode
(speaker notes, timer, next slide) · `T` contents · `?` shortcuts · `B` black screen.
Toolbar (move the mouse to the top): library, contents, overview, full screen, presenter mode, copy slide link,
PDF, offline download, edit.

**PDF:** toolbar → PDF opens the print view; choose *Save as PDF*, layout *Landscape*, margins *None*,
*Background graphics* on. One slide per page.

**Offline:** toolbar → download produces one `.html` file with Reveal.js, fonts, images and the deck inside.
It opens from any folder or USB stick with no internet.

## Themes

Add a theme by copying a block in `assets/css/themes.css`, renaming `.theme-<name>`, and setting
`"theme": "<name>"` in a deck. Themes only re-map colours, so any deck can switch theme without changes.

## Deployment (Cloudflare Workers & Pages)

The site is a Cloudflare **Worker with static assets only** (no server code), connected to
`HusamSafari/slides` with Workers Builds:

| Setting | Value |
|---|---|
| Worker name | `slides` |
| Production branch | `main` (every push deploys) |
| Build command | `npm run build` (runs `node tools/slides.mjs sync`) |
| Deploy command | `npx wrangler deploy` |
| Non-production branches | preview URLs (`npx wrangler versions upload`) |
| Config | `wrangler.jsonc` (assets = repo root, minus `.assetsignore`) |

Live: `https://slides.husam-safari.workers.dev`. Custom domain: add it later under
*Workers & Pages → slides → Settings → Domains & Routes*.

## Tests

```bash
python3 -m http.server 8787 &
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py http://localhost:8787/ --shots tests/screenshots
```

## Licences

Reveal.js — MIT (`assets/vendor/reveal/LICENSE`). IBM Plex Sans Arabic — SIL OFL 1.1 (`assets/fonts/OFL.txt`).
