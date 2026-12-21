#!/usr/bin/env node
// Slides command-line helper. Zero dependencies (Node 18+).
//
//   node tools/slides.mjs new <slug> [--title "..."] [--lang ar|en] [--subject "..."] [--category "..."]
//   node tools/slides.mjs sync        rebuild decks/registry.json and every decks/<slug>/index.html
//   node tools/slides.mjs check       validate every deck.json (used by CI and the Pages build)
//   node tools/slides.mjs sync --note "..."   same as sync, and attach a note to the changes it records
//
// sync also keeps decks/<slug>/history.json: a log of which slides were added, edited or removed and when
// (it compares each slide with the fingerprint saved last time). Run it before you commit.
//
// The Cloudflare Pages build command runs `node tools/slides.mjs sync`, so the
// library always matches the decks in the repository.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DECKS = join(ROOT, 'decks');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const args = process.argv.slice(2);
const cmd = args.shift();
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };

function readJSON(p) { return JSON.parse(readFileSync(p, 'utf8')); }
function writeJSON(p, o) { writeFileSync(p, JSON.stringify(o, null, 2) + '\n'); }

function stub(slug) {
  const tpl = readFileSync(join(ROOT, 'tools', 'player-template.html'), 'utf8');
  return tpl.replaceAll('{{ROOT}}', '../../').replace('{{DECK}}', ` window.SLIDES_DECK = ${JSON.stringify(slug)};`);
}

function validate(slug, deck) {
  const errs = [];
  if (deck.slug !== slug) errs.push(`slug "${deck.slug}" does not match folder "${slug}"`);
  if (!deck.title) errs.push('missing title');
  if (!Array.isArray(deck.slides) || !deck.slides.length) errs.push('no slides');
  const ids = new Set();
  (deck.slides || []).forEach((s, i) => {
    if (typeof s.html !== 'string' || !s.html.trim()) errs.push(`slide ${i + 1}: "html" is empty`);
    if (!s.id) errs.push(`slide ${i + 1}: missing id`);
    else if (ids.has(s.id)) errs.push(`slide ${i + 1}: duplicate id "${s.id}"`);
    ids.add(s.id);
  });
  // images referenced by the deck must exist
  const code = [deck.head || ''].concat((deck.slides || []).flatMap((s) => [s.html || '', s.css || '', s.js || ''])).join('\n');
  for (const m of code.matchAll(/["'(]\s*((?:\.\/)?img\/[^"')\s]+)/g)) {
    if (!existsSync(join(DECKS, slug, m[1]))) errs.push(`missing file: ${m[1]}`);
  }
  return errs;
}

function slideHash(s) {
  return createHash('sha1').update(JSON.stringify([s.title || '', s.html || '', s.css || '', s.js || '', s.notes || ''])).digest('hex').slice(0, 12);
}
function slideName(s) {
  return String(s.title || '').replace(/<[^>]+>/g, '').trim() || s.id;
}
// Record added / edited / removed slides in decks/<slug>/history.json
function track(slug, deck) {
  const p = join(DECKS, slug, 'history.json');
  const h = existsSync(p) ? readJSON(p) : { hashes: null, entries: [] };
  const now = new Date().toISOString().slice(0, 16) + 'Z', note = opt('note', '');
  const hashes = {}, found = [];
  deck.slides.forEach((s, i) => {
    const k = slideHash(s); hashes[s.id] = k;
    if (!h.hashes) return;                                      // first run: take a fingerprint only
    if (!(s.id in h.hashes)) found.push({ action: 'added', slide: s.id, n: i + 1, title: slideName(s) });
    else if (h.hashes[s.id] !== k) found.push({ action: 'edited', slide: s.id, n: i + 1, title: slideName(s) });
  });
  if (h.hashes) for (const id of Object.keys(h.hashes)) if (!(id in hashes)) found.push({ action: 'removed', slide: id, n: null, title: (h.titles && h.titles[id]) || id });
  const titles = Object.fromEntries(deck.slides.map((s) => [s.id, slideName(s)]));
  if (found.length || !h.hashes) {
    if (found.length) h.entries.unshift({ date: now, note, changes: found });
    writeJSON(p, { hashes, titles, entries: h.entries });
  }
  return h.entries;
}

function listDecks() {
  return readdirSync(DECKS).filter((d) => statSync(join(DECKS, d)).isDirectory() && existsSync(join(DECKS, d, 'deck.json'))).sort();
}

function sync({ quiet } = {}) {
  const entries = [];
  let bad = 0;
  for (const slug of listDecks()) {
    const deck = readJSON(join(DECKS, slug, 'deck.json'));
    const errs = validate(slug, deck);
    if (errs.length) { bad++; console.error(`✗ ${slug}\n  - ` + errs.join('\n  - ')); }
    writeFileSync(join(DECKS, slug, 'index.html'), stub(slug));
    if (deck.visibility === 'hidden') continue;
    const log = track(slug, deck);
    const last = log[0];
    const thumb = ['thumb.jpg', 'thumb.png', 'thumb.webp'].find((f) => existsSync(join(DECKS, slug, f)));
    entries.push({
      slug, title: deck.title, description: deck.description || '', subject: deck.subject || '', category: deck.category || '',
      lang: deck.lang || 'ar', dir: deck.dir || (deck.lang === 'en' ? 'ltr' : 'rtl'),       slides: deck.slides.length, thumbnail: thumb ? `decks/${slug}/${thumb}` : '', updated: deck.updated || '',
      flags: deck.slides.reduce((n, s) => n + (s.flags ? s.flags.length : 0), 0), order: deck.order ?? 100,
      changes: log.reduce((n, e) => n + e.changes.length, 0),
      lastChange: last ? { date: last.date, count: last.changes.length, slide: last.changes[0].slide, n: last.changes[0].n, title: last.changes[0].title, action: last.changes[0].action } : null
    });
  }
  entries.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  writeJSON(join(DECKS, 'registry.json'), { generated: 'node tools/slides.mjs sync', decks: entries });
  if (!quiet) console.log(`✓ registry: ${entries.length} deck(s)`);
  return bad;
}

function create(slug) {
  if (!slug || !SLUG.test(slug)) { console.error('Usage: new <slug>  (lowercase letters, digits and dashes)'); process.exit(1); }
  const dir = join(DECKS, slug);
  if (existsSync(join(dir, 'deck.json'))) { console.error(`decks/${slug} already exists`); process.exit(1); }
  mkdirSync(join(dir, 'img'), { recursive: true });
  const lang = opt('lang', 'ar');
  const ar = lang === 'ar';
  const deck = {
    slug, title: opt('title', ar ? 'عنوان العرض' : 'Presentation title'),
    description: '', subject: opt('subject', ''), category: opt('category', ''),
    lang, dir: ar ? 'rtl' : 'ltr', transition: 'slide', head: '', updated: new Date().toISOString().slice(0, 10),
    slides: [
      { id: 'slide-1', title: ar ? 'الشريحة الأولى' : 'First slide',
        html: `<main style="padding:64px"><h1 style="font-weight:500;font-size:52px;margin:0">${ar ? 'عنوان العرض' : 'Presentation title'}</h1></main>` }
    ]
  };
  writeJSON(join(dir, 'deck.json'), deck);
  sync({ quiet: true });
  console.log(`✓ created decks/${slug}/ — open /decks/${slug}/ or edit at /editor.html?deck=${slug}`);
}

if (cmd === 'new') create(args[0]);
else if (cmd === 'sync') process.exit(sync() ? 1 : 0);
else if (cmd === 'check') {
  let bad = 0;
  for (const slug of listDecks()) { const e = validate(slug, readJSON(join(DECKS, slug, 'deck.json'))); if (e.length) { bad++; console.error(`✗ ${slug}: ` + e.join('; ')); } else console.log(`✓ ${slug}`); }
  process.exit(bad ? 1 : 0);
} else {
  console.log('Slides tools\n  new <slug> [--title ..] [--lang ar|en]\n  sync\n  check');
}
