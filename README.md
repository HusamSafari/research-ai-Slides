# Slides — static presentation platform   

https://slides.ornev-tech.workers.dev/

Slides is a reusable, fully static presentation platform built on [Reveal.js](https://revealjs.com).
No backend, no database, no server: plain HTML, CSS and JavaScript hosted on Cloudflare Pages.
GitHub is the source of truth for every presentation.

- **Library** (`/`) — every presentation with title, thumbnail, description, slide count, grouped by subject and filterable by category.
- **Player** (`/decks/<slug>/`) — 16:9 Reveal.js player, Arabic RTL and English LTR, keyboard/touch navigation, contents panel with thumbnails, overview mode, direct links to slides (`#/slide-id`), speaker notes and presenter mode, transitions, PDF export (one slide per page), offline single-file HTML download.
- **Editor** (`/editor.html?deck=<slug>`) — HTML / CSS / JavaScript per slide with live preview, add a whole `.html` file as a slide, duplicate, delete and rearrange (buttons or drag and drop), undo/redo, local drafts, JSON import/export, “Publish to GitHub” helper. No credentials or tokens in the code.

## Repository layout

```
index.html              library homepage
present.html            generic player (?deck=<slug> or ?draft=<slug>)
editor.html             browser editor
decks/registry.json     generated list of decks shown in the library
decks/<slug>/deck.json  one presentation (all content lives here)
decks/<slug>/img/       its images
decks/<slug>/index.html generated player page → URL /decks/<slug>/
assets/js/render.js     builds each slide's sandboxed HTML document (player, editor, export)
assets/js/player.js     Reveal.js player + toolbar
assets/js/editor.js     editor
assets/js/export.js     offline single-file export
assets/css/slides.css   slide canvas (sandboxed HTML frames)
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

## deck.json — every slide is HTML

```jsonc
{
  "slug": "my-talk",              // folder name and URL
  "title": "My talk",
  "description": "One line for the library card",
  "subject": "Group heading in the library",
  "category": "Filter chip in the library",
  "lang": "ar", "dir": "rtl",     // "en" + "ltr" for English
  "transition": "slide",          // slide | fade | convex | concave | zoom | none
  "head": "<style>…</style><script>…</script>",   // shared template: added to every slide's <head>
  "visibility": "public",         // "hidden" keeps it out of the library (URL still works)
  "slides": [
    {
      "id": "calculator",         // used in links: /decks/my-talk/#/calculator
      "title": "Calculator",      // shown in the contents panel
      "html": "<main>…</main>",   // slide markup, or a complete <!DOCTYPE html> page
      "css": "main { padding: 64px }",
      "js": "document.querySelector('main').textContent = 6 * 7;",
      "notes": "speaker notes",
      "transition": "fade"
    }
  ]
}
```

- Each slide is a **1280×720** page that runs in a sandboxed `<iframe>` (`allow-scripts`, no same-origin):
  scripts run (calculators, charts, small apps, forms) but cannot read the site, other slides or saved drafts.
- `head` is the deck's own template: put shared CSS, fonts or helper scripts there once.
- A complete HTML document in `html` (starting with `<!DOCTYPE html>`) is used exactly as written.
- Images and other files go in `decks/<slug>/img/` and are referenced as `img/file.png`.
- Built-in CSS variables: `--font --ink --ink-2 --muted --bg --bg-2 --card --line --slate --brass --olive --night --gold --brand`.
- Keys pressed inside a slide (outside form fields) still drive the presentation.

## Presenter script

The speaker icon in the player's toolbar downloads the **presenter script**: a table with one row per slide —
number, a picture of the slide with its title, and the points to say (each sentence of the slide's *notes*
becomes one bullet). Choose **Word (.docx)** or **print / PDF**. Write the notes in the editor (Slide info → Notes).

## Change log

`node tools/slides.mjs sync` keeps `decks/<slug>/history.json`: every time it runs it compares each slide with the
fingerprint saved last time and records which slides were **added**, **edited** or **removed**, with the time.
Add a note with `node tools/slides.mjs sync --note "what changed"`. Run sync before every commit.

- Library cards show the last change: when, and which slide (click it to open that slide).
- `changes.html?deck=<slug>` lists every change, newest first; pick a slide to see only its history.
- In the editor, **Slide info** shows the history of the current slide.

## Editing text directly

In the editor, **✎ Click to edit text** is on by default: click any text in the preview, type, press Enter
(Esc cancels, Shift+Enter adds a line). Text written in the slide HTML is changed in the HTML; text that the
slide's JavaScript writes (dashboards, charts) is found in the JavaScript and changed there. If the same text
appears more than once in the code, the editor asks you to change it in the HTML or JavaScript tab.
Turn the button off to click buttons and tabs inside interactive slides.

## Password screen

`assets/js/gate.js` puts a password screen in front of every page and remembers it in the browser.
It is a simple lock for a static site, not real security: the files stay public. For real protection use
Cloudflare Access (Zero Trust → Access → Applications) on the site's domain.
To change the password, open the browser console on the site, run `gateHash('slides:<new password>')`
and put the result in `HASHES` in `assets/js/gate.js`.

## Download: PDF, PowerPoint, Google Slides

The player's **Download** button offers:

| Option | What you get |
|---|---|
| PDF | A `.pdf` file, one 16:9 page per slide |
| PowerPoint (.pptx) | A `.pptx` that opens in PowerPoint and Keynote, with the speaker notes |
| Google Slides | Uploaded to your Google Drive and converted to Google Slides — or, without a Google client ID, a `.pptx` to open in Google Slides (File → Open → Upload) |
| Print / save PDF | The browser's print dialog, with real selectable text |
| Offline copy | One HTML file that works without internet |

How it works: every slide is loaded once more in a hidden sandboxed frame, draws itself as an image
(`assets/vendor/modern-screenshot.js`), and the images become the PDF pages or the slides of the `.pptx`
(`assets/vendor/pptxgen.bundle.js`). In the PDF, PowerPoint and Google Slides copies each slide is a picture,
so its text cannot be edited there. Interactive slides are saved as they look when they open. Works best in Chrome or Edge.
The frames load fonts from the site, so `_headers` allows `Access-Control-Allow-Origin: *` on `/assets/*` and `/decks/*`.

### Google Slides directly in Drive (optional)

1. In Google Cloud Console create a project, enable the **Google Drive API**, and set up the OAuth consent screen.
2. Create an OAuth client ID of type **Web application**. Under *Authorized JavaScript origins* add your site, e.g. `https://slides.<account>.workers.dev`.
3. Put the client ID in `assets/js/site.js` → `googleClientId: '…'` (a client ID is public; there is no secret).

The viewer then signs in with Google, the deck is uploaded to their Drive (scope `drive.file`: the app sees only files it creates), and a link to the new Google Slides deck appears.

## Player shortcuts

`→ ←` navigate (reversed automatically for RTL) · `Esc`/`O` overview · `F` full screen · `S` presenter mode
(speaker notes, timer, next slide) · `T` contents · `?` shortcuts · `B` black screen.
Toolbar (move the mouse to the top): library, contents, overview, full screen, presenter mode, copy slide link,
PDF, offline download, edit.

**PDF:** toolbar → PDF opens the print view; choose *Save as PDF*, layout *Landscape*, margins *None*,
*Background graphics* on. One slide per page.

**Offline:** toolbar → download produces one `.html` file with Reveal.js, fonts, images and the deck inside.
It opens from any folder or USB stick with no internet.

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


## Format bar (editor)
Click any text in the editor preview: a bar appears above the slide with font size, font, text/background colour, bold/italic, alignment, "parent element" and reset. Drag the blue ✥ handle (or Alt + arrow keys) to move the element. Every change is written into the slide's HTML as an inline style (`font-size`, `color`, `translate`, …), so it survives export and is visible in the HTML tab. Note: regenerating a deck from a generator script overwrites such edits.

## Editing workflow (single source of truth)
- `decks/<slug>/deck.json` is the only source. The old generator is frozen in `tools/legacy-generator/` and refuses to overwrite it.
- Header chips in the editor: last save time + version number, **Unpublished changes** (draft differs from GitHub), and the backup-folder switch.
- **Publish → Save to repository** commits `deck.json` through the GitHub API with a token you paste (fine-grained, Contents read/write on this repo only). It is kept in `sessionStorage` (cleared when the tab closes), never in a file. It refuses to save if the file on GitHub changed after you opened the editor.
- **Backup folder** (Chrome/Edge): pick a folder once; a timestamped JSON copy is written at most every 5 minutes while you edit.
- **Data**: key figures live in `deck.data`; their values in slide HTML are wrapped as `<span data-k="key">…</span>` and update everywhere when changed from the Data dialog.
