#!/usr/bin/env node
// Slides command-line helper. Zero dependencies (Node 18+).
//
//   node tools/slides.mjs new <slug> [--title "..."] [--lang ar|en] [--subject "..."] [--category "..."]
//   node tools/slides.mjs sync        rebuild decks/registry.json and every decks/<slug>/index.html
//   node tools/slides.mjs check       validate every deck.json (used by CI and the Pages build)
//
// The Cloudflare Pages build command runs `node tools/slides.mjs sync`, so the
// library always matches the decks in the repository.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DECKS = join(ROOT, 'decks');
const TEMPLATES = ['cover', 'section', 'agenda', 'bullets', 'cards', 'rows', 'columns', 'procon', 'table', 'stats', 'chart', 'timeline', 'flow', 'split', 'image', 'references', 'sources', 'thanks'];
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
    if (!TEMPLATES.includes(s.template)) errs.push(`slide ${i + 1}: unknown template "${s.template}"`);
    if (!s.id) errs.push(`slide ${i + 1}: missing id`);
    else if (ids.has(s.id)) errs.push(`slide ${i + 1}: duplicate id "${s.id}"`);
    ids.add(s.id);
  });
  // images referenced by the deck must exist
  JSON.stringify(deck, (k, v) => {
    if (['image', 'logo', 'thumb', 'src'].includes(k) && typeof v === 'string' && v && !/^(https?:|data:|\/)/.test(v)) {
      if (!existsSync(join(DECKS, slug, v))) errs.push(`missing image file: ${v}`);
    }
    return v;
  });
  return errs;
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
    const thumb = ['thumb.jpg', 'thumb.png', 'thumb.webp'].find((f) => existsSync(join(DECKS, slug, f)));
    entries.push({
      slug, title: deck.title, description: deck.description || '', subject: deck.subject || '', category: deck.category || '',
      lang: deck.lang || 'ar', dir: deck.dir || (deck.lang === 'en' ? 'ltr' : 'rtl'), theme: deck.theme || 'academic',
      slides: deck.slides.length, thumbnail: thumb ? `decks/${slug}/${thumb}` : '', updated: deck.updated || '',
      flags: deck.slides.reduce((n, s) => n + (s.flags ? s.flags.length : 0), 0), order: deck.order ?? 100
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
    description: ar ? 'وصف قصير للعرض.' : 'Short description.',
    subject: opt('subject', ar ? 'عام' : 'General'), category: opt('category', ar ? 'عروض' : 'Talks'),
    lang, dir: ar ? 'rtl' : 'ltr', theme: 'academic', transition: 'slide', footer: '', updated: new Date().toISOString().slice(0, 10),
    slides: [
      { id: 'cover', template: 'cover', tone: 'beige', eyebrow: ar ? 'اسم المقرر' : 'Course', title: ar ? 'عنوان العرض' : 'Presentation title', subtitle: '', presenter: '' },
      { id: 'intro', template: 'bullets', tone: 'blue', title: ar ? 'المحاور' : 'Outline', items: [ar ? 'النقطة الأولى' : 'First point', ar ? 'النقطة الثانية' : 'Second point'], notes: '' },
      { id: 'thanks', template: 'thanks', tone: 'beige', title: ar ? 'شكرًا لكم' : 'Thank you', subtitle: ar ? 'أسئلة؟' : 'Questions?' }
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
