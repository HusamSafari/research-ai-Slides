/* Slides — browser slide editor.
   Edits a deck in the browser and keeps it as a local draft (localStorage).
   GitHub stays the source of truth: the editor exports deck.json and opens the
   right GitHub page to commit it. No credentials or tokens live in this code. */
(function () {
  'use strict';
  var R = window.SlideRender, I = window.Slidesi18n, t = I.t, TPL = R.templates;
  var SITE = window.SLIDES_SITE || { repo: '', branch: 'main' };
  var params = new URLSearchParams(location.search);
  var deck, published = null, cur = 0, history = [], future = [], saveTimer;
  var TONES = ['blue', 'purple', 'green', 'peach', 'beige', 'dark'];

  function $(s) { return document.querySelector(s); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function key() { return 'slides.draft.' + deck.slug; }
  function base() { return 'decks/' + encodeURIComponent(deck.slug) + '/'; }
  function status(msg) { var s = $('#status'); s.textContent = msg; clearTimeout(s._t); s._t = setTimeout(function () { s.textContent = isDraft() ? t('draft') : ''; }, 2200); }
  function isDraft() { return !!I.store(key()); }

  // ---------- persistence ----------
  function snapshot() { history.push(JSON.stringify(deck)); if (history.length > 100) history.shift(); future = []; }
  function changed(opts) {
    opts = opts || {};
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      deck.updated = new Date().toISOString().slice(0, 10);
      I.store(key(), JSON.stringify(deck));
      var list = JSON.parse(I.store('slides.drafts') || '[]'); if (list.indexOf(deck.slug) < 0) { list.push(deck.slug); I.store('slides.drafts', JSON.stringify(list)); }
      status(t('saved'));
    }, 400);
    if (!opts.keepForm) renderAll(); else { renderList(); renderCanvas(); }
  }
  function undo() { if (!history.length) return; future.push(JSON.stringify(deck)); deck = JSON.parse(history.pop()); cur = Math.min(cur, deck.slides.length - 1); changed(); }
  function redo() { if (!future.length) return; history.push(JSON.stringify(deck)); deck = JSON.parse(future.pop()); changed(); }

  function newDeck() {
    var slug = t('newSlug') === 'عرض-جديد' ? 'new-deck-' + Date.now().toString(36).slice(-4) : 'new-deck-' + Date.now().toString(36).slice(-4);
    var ar = I.lang === 'ar';
    return {
      slug: slug, title: ar ? 'عرض جديد' : 'New presentation', description: '', subject: ar ? 'عام' : 'General', category: '',
      lang: ar ? 'ar' : 'en', dir: ar ? 'rtl' : 'ltr', theme: 'academic', transition: 'slide', footer: '',
      slides: [Object.assign({ id: 'cover', tone: 'beige' }, clone(TPL.cover.sample), ar ? { eyebrow: 'اسم المقرر', title: 'عنوان العرض', subtitle: 'عنوان فرعي', presenter: 'اسم المقدم' } : {})]
    };
  }
  function load() {
    var slug = params.get('deck');
    if (params.get('new') || !slug) { deck = newDeck(); changed(); return Promise.resolve(); }
    return fetch('decks/' + encodeURIComponent(slug) + '/deck.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { published = d; }, function () { published = null; })
      .then(function () {
        var draft = I.store('slides.draft.' + slug);
        deck = draft ? JSON.parse(draft) : (published ? clone(published) : Object.assign(newDeck(), { slug: slug }));
        renderAll(); status(draft ? t('draft') : t('published'));
      });
  }

  // ---------- rendering ----------
  function applyDir() {
    document.documentElement.lang = I.lang; document.documentElement.dir = I.dir();
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
  }
  function renderAll() { renderHead(); renderList(); renderCanvas(); renderForm(); }
  function renderHead() { $('#deck-title').textContent = deck.title + '  ·  ' + deck.slug; document.title = deck.title + ' — Slides'; }

  function thumb(s, i) {
    var box = el('div', { class: 'ed-thumb' });
    var c = el('div', { class: 'thumb-canvas sl theme-' + (deck.theme || 'academic'), dir: deck.dir });
    c.innerHTML = R.sectionHTML(s, { deck: deck, index: i, base: base() }).replace(/<aside class="notes">[\s\S]*?<\/aside>/, '');
    box.appendChild(c);
    return box;
  }
  var dragFrom = null;
  function renderList() {
    var ol = $('#slides'); ol.innerHTML = '';
    deck.slides.forEach(function (s, i) {
      var li = el('li', { class: i === cur ? 'active' : '', draggable: 'true', tabindex: '0', 'data-i': i,
        onclick: function () { select(i); },
        onkeydown: function (e) { if (e.key === 'Enter') select(i); },
        ondragstart: function (e) { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); li.classList.add('dragging'); },
        ondragend: function () { li.classList.remove('dragging'); },
        ondragover: function (e) { e.preventDefault(); li.classList.add('over'); },
        ondragleave: function () { li.classList.remove('over'); },
        ondrop: function (e) { e.preventDefault(); li.classList.remove('over'); if (dragFrom != null && dragFrom !== i) move(dragFrom, i); dragFrom = null; }
      }, [
        el('span', { class: 'ed-num', text: String(i + 1) }),
        thumb(s, i),
        el('span', { class: 'ed-cap', text: (TPL[s.template] ? TPL[s.template].label : s.template) + (s.flags && s.flags.length ? '  ⚑' + s.flags.length : '') })
      ]);
      ol.appendChild(li);
    });
    $('#pos').textContent = (cur + 1) + ' / ' + deck.slides.length;
  }
  function renderCanvas() {
    var c = $('#canvas');
    c.className = 'ed-canvas sl theme-' + (deck.theme || 'academic');
    c.setAttribute('dir', deck.dir || 'rtl'); c.setAttribute('lang', deck.lang || 'ar');
    var s = deck.slides[cur];
    c.innerHTML = s ? R.sectionHTML(s, { deck: deck, index: cur, base: base() }).replace(/<aside class="notes">[\s\S]*?<\/aside>/, '') : '';
    fit();
  }
  function fit() {
    var w = $('#canvas-wrap'), c = $('#canvas');
    var k = Math.min((w.clientWidth - 24) / 1280, (w.clientHeight - 24) / 720);
    c.style.transform = 'scale(' + Math.max(k, 0.1) + ')';
    c.style.left = ((w.clientWidth - 1280 * k) / 2) + 'px'; c.style.top = ((w.clientHeight - 720 * k) / 2) + 'px';
  }
  function select(i) { cur = Math.max(0, Math.min(deck.slides.length - 1, i)); renderList(); renderCanvas(); renderForm(); var a = document.querySelector('.ed-slides > li.active'); if (a) a.scrollIntoView({ block: 'nearest' }); }

  // ---------- slide operations ----------
  function uid(base) { var id = base, n = 2; var ids = deck.slides.map(function (s) { return s.id; }); while (ids.indexOf(id) >= 0) id = base + '-' + n++; return id; }
  function add(tpl) {
    snapshot();
    var s = clone(TPL[tpl].sample); s.id = uid(tpl); s.tone = deck.slides[cur] ? deck.slides[cur].tone || 'blue' : 'blue';
    deck.slides.splice(cur + 1, 0, s); cur++; changed();
  }
  function dup() { snapshot(); var s = clone(deck.slides[cur]); s.id = uid(s.id.replace(/-\d+$/, '')); deck.slides.splice(cur + 1, 0, s); cur++; changed(); }
  function del() {
    if (deck.slides.length <= 1 || !confirm(t('confirmDelete'))) return;
    snapshot(); deck.slides.splice(cur, 1); cur = Math.min(cur, deck.slides.length - 1); changed();
  }
  function move(from, to) {
    if (to < 0 || to >= deck.slides.length) return;
    snapshot(); var s = deck.slides.splice(from, 1)[0]; deck.slides.splice(to, 0, s); cur = to; changed();
  }

  // ---------- property form ----------
  function field(labelText, input, wide) { return el('label', { class: 'fld' + (wide ? ' wide' : '') }, [el('span', { text: labelText }), input]); }
  function bindText(obj, k, multiline, after) {
    var inp = el(multiline ? 'textarea' : 'input', { rows: multiline ? 3 : null, dir: 'auto' });
    inp.value = obj[k] == null ? '' : obj[k];
    inp.addEventListener('focus', snapshot, { once: true });
    inp.addEventListener('input', function () { if (inp.value === '') delete obj[k]; else obj[k] = inp.value; if (after) after(); changed({ keepForm: true }); });
    return inp;
  }
  function bindNumber(obj, k) {
    var inp = el('input', { type: 'number', step: 'any' }); inp.value = obj[k] == null ? '' : obj[k];
    inp.addEventListener('input', function () { if (inp.value === '') delete obj[k]; else obj[k] = +inp.value; changed({ keepForm: true }); });
    return inp;
  }
  function bindSelect(obj, k, options, blank) {
    var sel = el('select');
    if (blank) sel.appendChild(el('option', { value: '', text: blank }));
    options.forEach(function (o) { sel.appendChild(el('option', { value: o, text: o })); });
    sel.value = obj[k] || '';
    sel.addEventListener('change', function () { snapshot(); if (sel.value) obj[k] = sel.value; else delete obj[k]; changed({ keepForm: true }); });
    return sel;
  }
  function bindImage(obj, k) {
    var wrap = el('div', { class: 'img-fld' });
    var inp = bindText(obj, k, false, function () { prev.src = resolve(obj[k]); });
    inp.setAttribute('dir', 'ltr'); inp.placeholder = 'img/picture.jpg';
    var prev = el('img', { alt: '', src: resolve(obj[k]) });
    var file = el('input', { type: 'file', accept: 'image/*', hidden: true });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      if (f.size > 400 * 1024) alert(t('bigImage'));
      var r = new FileReader(); r.onload = function () { snapshot(); obj[k] = r.result; inp.value = ''; prev.src = r.result; changed({ keepForm: true }); }; r.readAsDataURL(f);
    });
    var btn = el('button', { type: 'button', class: 'btn ghost sm', text: t('uploadImg'), onclick: function () { file.click(); } });
    wrap.appendChild(inp); wrap.appendChild(btn); wrap.appendChild(file); if (obj[k]) wrap.appendChild(prev);
    return wrap;
    function resolve(v) { return !v ? '' : /^(data:|https?:|\/)/.test(v) ? v : base() + v; }
  }
  function linesField(obj, k, toText, fromText) {
    var ta = el('textarea', { rows: 5, dir: 'auto' });
    ta.value = (obj[k] || []).map(toText).join('\n');
    ta.addEventListener('focus', snapshot, { once: true });
    ta.addEventListener('input', function () { obj[k] = ta.value.split('\n').filter(function (l) { return l.trim(); }).map(fromText); changed({ keepForm: true }); });
    return ta;
  }
  var asTerm = {
    to: function (i) { return typeof i === 'string' ? i : (i.term + ': ' + i.text); },
    from: function (l) { var m = l.match(/^([^:：]{1,40})[:：]\s*(.+)$/); return m ? { term: m[1].trim(), text: m[2].trim() } : l.trim(); }
  };
  function groupField(obj, f) {
    obj[f.k] = obj[f.k] || [];
    var box = el('div', { class: 'grp' });
    obj[f.k].forEach(function (item, i) {
      var card = el('fieldset', { class: 'grp-item' });
      card.appendChild(el('legend', {}, [
        el('span', { text: '#' + (i + 1) }),
        el('button', { type: 'button', class: 'mini', title: 'Up', text: '↑', onclick: function () { if (i) { snapshot(); var a = obj[f.k]; a.splice(i - 1, 0, a.splice(i, 1)[0]); changed(); } } }),
        el('button', { type: 'button', class: 'mini', title: 'Down', text: '↓', onclick: function () { var a = obj[f.k]; if (i < a.length - 1) { snapshot(); a.splice(i + 1, 0, a.splice(i, 1)[0]); changed(); } } }),
        el('button', { type: 'button', class: 'mini danger', title: t('remove'), text: '×', onclick: function () { snapshot(); obj[f.k].splice(i, 1); changed(); } })
      ]));
      f.sub.forEach(function (sf) {
        var inp;
        if (sf.type === 'textarea') inp = bindText(item, sf.k, true);
        else if (sf.type === 'number') inp = bindNumber(item, sf.k);
        else if (sf.type === 'image') inp = bindImage(item, sf.k);
        else if (sf.type === 'links') inp = linesField(item, sf.k, function (x) { return x.to ? x.text + ' | ' + x.to : (x.text || x); }, function (l) { var p = l.split('|'); return p[1] ? { text: p[0].trim(), to: p[1].trim() } : { text: l.trim() }; });
        else inp = bindText(item, sf.k, false);
        card.appendChild(field(sf.label, inp));
      });
      box.appendChild(card);
    });
    box.appendChild(el('button', { type: 'button', class: 'btn ghost sm', text: '+ ' + t('addItem'), onclick: function () {
      snapshot(); var o = {}; f.sub.forEach(function (sf) { o[sf.k] = sf.type === 'links' ? [] : ''; }); obj[f.k].push(o); changed();
    } }));
    return box;
  }
  function tableField(s) {
    var wrap = el('div', { class: 'tbl-fld' });
    var head = el('input', { dir: 'auto' }); head.value = (s.headers || []).join(' | ');
    var rows = el('textarea', { rows: 6, dir: 'auto' }); rows.value = (s.rows || []).map(function (r) { return r.join(' | '); }).join('\n');
    [head, rows].forEach(function (x) { x.addEventListener('focus', snapshot, { once: true }); });
    head.addEventListener('input', function () { s.headers = head.value.split('|').map(function (c) { return c.trim(); }); changed({ keepForm: true }); });
    rows.addEventListener('input', function () { s.rows = rows.value.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return l.split('|').map(function (c) { return c.trim(); }); }); changed({ keepForm: true }); });
    wrap.appendChild(field('Headers (a | b | c)', head, true)); wrap.appendChild(field('Rows — one per line (a | b | c)', rows, true));
    return wrap;
  }
  function sideField(s, k) {
    s[k] = s[k] || { title: '', items: [] };
    var w = el('div', { class: 'grp-item' });
    w.appendChild(field('Title', bindText(s[k], 'title')));
    w.appendChild(field('Items — "Term: text" per line', linesField(s[k], 'items', asTerm.to, asTerm.from)));
    return w;
  }
  function boxField(s, k) {
    s[k] = s[k] || { title: '', text: '' };
    var w = el('div', { class: 'grp-item' });
    w.appendChild(field('Title', bindText(s[k], 'title'))); w.appendChild(field('Text', bindText(s[k], 'text', true)));
    return w;
  }

  function renderForm() {
    var form = $('#form'); form.innerHTML = '';
    var s = deck.slides[cur]; if (!s) return;
    var def = TPL[s.template] || { fields: [] };
    // template switcher
    var tplSel = el('select');
    Object.keys(TPL).forEach(function (k) { tplSel.appendChild(el('option', { value: k, text: TPL[k].label })); });
    tplSel.value = s.template;
    tplSel.addEventListener('change', function () { snapshot(); s.template = tplSel.value; changed(); });
    form.appendChild(field(t('template'), tplSel));
    var row = el('div', { class: 'fld-row' });
    row.appendChild(field(t('slideId'), (function () { var i = bindText(s, 'id'); i.setAttribute('dir', 'ltr'); i.pattern = '[A-Za-z0-9_-]+'; return i; })()));
    row.appendChild(field(t('tone'), bindSelect(s, 'tone', TONES)));
    form.appendChild(row);
    def.fields.forEach(function (f) {
      var inp;
      switch (f.type) {
        case 'textarea': inp = bindText(s, f.k, true); break;
        case 'number': inp = bindNumber(s, f.k); break;
        case 'select': inp = bindSelect(s, f.k, f.options, t('defaultOpt')); break;
        case 'image': inp = bindImage(s, f.k); break;
        case 'list': inp = linesField(s, f.k, String, function (l) { return l.trim(); }); break;
        case 'terms': inp = linesField(s, f.k, asTerm.to, asTerm.from); break;
        case 'group': inp = groupField(s, f); break;
        case 'table': inp = tableField(s); break;
        case 'side': inp = sideField(s, f.k); break;
        case 'box': inp = boxField(s, f.k); break;
        default: inp = bindText(s, f.k);
      }
      form.appendChild(field(f.label, inp, ['group', 'table', 'side', 'box'].indexOf(f.type) >= 0));
    });
    form.appendChild(field(t('transitionSlide'), bindSelect(s, 'transition', ['slide', 'fade', 'convex', 'concave', 'zoom', 'none'], t('defaultOpt'))));
    form.appendChild(field(t('notes'), bindText(s, 'notes', true)));
    if (s.flags && s.flags.length) {
      form.appendChild(el('div', { class: 'flags' }, [el('strong', { text: t('flags') })].concat(s.flags.map(function (f) {
        return el('p', { html: '<span class="flag-tag flag-' + R.esc(f.type) + '">' + R.esc(f.type) + '</span> ' + R.md(f.text) });
      }))));
    }
    $('#json').value = JSON.stringify(s, null, 2); $('#json-err').textContent = '';
  }

  // ---------- dialogs / actions ----------
  function picker() {
    var g = $('#tpl-grid'); g.innerHTML = '';
    Object.keys(TPL).forEach(function (k) {
      var s = clone(TPL[k].sample); s.id = 'p-' + k; s.tone = k === 'cover' || k === 'section' || k === 'thanks' ? 'beige' : 'blue';
      var b = el('button', { type: 'button', class: 'tpl', onclick: function () { $('#picker').close(); add(k); } }, [thumb(s, 0), el('span', { text: TPL[k].label })]);
      g.appendChild(b);
    });
    $('#picker').showModal(); scaleThumbs($('#tpl-grid'));
  }
  function scaleThumbs(root) {
    requestAnimationFrame(function () {
      root.querySelectorAll('.ed-thumb').forEach(function (b) { var c = b.firstChild; if (c) c.style.transform = 'scale(' + (b.clientWidth / 1280) + ')'; });
    });
  }
  function settings() {
    var f = $('#deck-form');
    ['title', 'slug', 'description', 'subject', 'category', 'lang', 'theme', 'transition', 'footer'].forEach(function (k) { f.elements[k].value = deck[k] || (k === 'theme' ? 'academic' : k === 'transition' ? 'slide' : ''); });
    $('#deck-dlg').showModal();
  }
  $('#deck-dlg').addEventListener('close', function () {
    var v = $('#deck-dlg').returnValue, f = $('#deck-form');
    if (v === 'reset') {
      if (confirm(t('confirmDiscard'))) { I.store(key(), ''); try { localStorage.removeItem(key()); } catch (e) {} location.reload(); }
      return;
    }
    if (v !== 'ok') return;
    snapshot();
    var oldSlug = deck.slug;
    ['title', 'slug', 'description', 'subject', 'category', 'lang', 'theme', 'transition', 'footer'].forEach(function (k) { deck[k] = f.elements[k].value.trim(); });
    deck.dir = deck.lang === 'ar' ? 'rtl' : 'ltr';
    if (oldSlug !== deck.slug) { try { localStorage.removeItem('slides.draft.' + oldSlug); } catch (e) {} history.replaceState(null, '', '?deck=' + encodeURIComponent(deck.slug)); }
    changed();
  });

  function download(name, text) { window.SlidesExport.save(name, text, 'application/json'); }
  function exportJson() { download(deck.slug + '.deck.json', JSON.stringify(deck, null, 2) + '\n'); }
  function importJson(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.slides) || !d.slug) throw new Error('deck.json needs "slug" and "slides"');
        snapshot(); deck = d; cur = 0; changed(); status(t('imported'));
      } catch (e) { alert(t('invalidJson') + ': ' + e.message); }
    };
    r.readAsText(file);
  }
  function publish() {
    var path = 'decks/' + deck.slug + '/deck.json';
    var exists = !!published && published.slug === deck.slug;
    var gh = SITE.repo ? 'https://github.com/' + SITE.repo + (exists ? '/edit/' + SITE.branch + '/' + path : '/new/' + SITE.branch + '?filename=' + encodeURIComponent(path)) : '';
    var hasData = JSON.stringify(deck).indexOf('"data:image') >= 0;
    var ar = I.lang === 'ar';
    $('#publish-body').innerHTML = (ar
      ? '<ol><li>انسخ محتوى العرض (الزر بالأسفل) أو نزّل ملف JSON.</li><li>افتح الملف على GitHub والصق المحتوى مكان القديم، ثم اضغط <b>Commit changes</b>.</li><li>Cloudflare Pages ينشر التعديل تلقائيًا خلال دقيقة أو اثنتين.</li></ol><p class="muted">المحرر لا يحفظ أي كلمة مرور أو مفتاح؛ تسجيل الدخول يتم على GitHub نفسه.</p>'
      : '<ol><li>Copy the deck (button below) or download the JSON file.</li><li>Open the file on GitHub, paste over the old content and press <b>Commit changes</b>.</li><li>Cloudflare Pages redeploys automatically within a minute or two.</li></ol><p class="muted">The editor stores no password or token; you sign in on GitHub itself.</p>') +
      (hasData ? '<p class="warn">' + (ar ? 'تنبيه: بعض الصور مضمّنة داخل JSON. الأفضل رفعها في مجلد decks/' + R.esc(deck.slug) + '/img وكتابة اسم الملف بدلًا منها.' : 'Some images are embedded in the JSON. Better upload them to decks/' + R.esc(deck.slug) + '/img and reference the file name.') + '</p>' : '') +
      '<p><code dir="ltr">' + R.esc(path) + '</code></p>';
    var acts = el('div', { class: 'publish-acts' }, [
      el('button', { type: 'button', class: 'btn', text: ar ? 'نسخ JSON' : 'Copy JSON', onclick: function () {
        navigator.clipboard.writeText(JSON.stringify(deck, null, 2) + '\n').then(function () { status(ar ? 'تم النسخ' : 'Copied'); });
      } }),
      el('button', { type: 'button', class: 'btn ghost', text: t('exportJson'), onclick: exportJson }),
      gh ? el('a', { class: 'btn ghost', href: gh, target: '_blank', rel: 'noopener', text: ar ? 'فتح على GitHub' : 'Open on GitHub' }) : null
    ]);
    $('#publish-body').appendChild(acts);
    $('#publish-dlg').showModal();
  }

  // ---------- wiring ----------
  applyDir();
  $('#add').onclick = picker;
  $('#dup').onclick = dup; $('#del').onclick = del;
  $('#up').onclick = function () { move(cur, cur - 1); }; $('#down').onclick = function () { move(cur, cur + 1); };
  $('#prev').onclick = function () { select(cur - 1); }; $('#next').onclick = function () { select(cur + 1); };
  $('#settings').onclick = settings; $('#deck-title').onclick = settings;
  $('#export').onclick = exportJson;
  $('#import').onclick = function () { $('#import-file').click(); };
  $('#import-file').onchange = function (e) { if (e.target.files[0]) importJson(e.target.files[0]); e.target.value = ''; };
  $('#publish').onclick = publish;
  $('#undo').onclick = undo; $('#redo').onclick = redo;
  $('#present').onclick = function () {
    I.store(key(), JSON.stringify(deck));
    window.open('present.html?draft=' + encodeURIComponent(deck.slug) + '#/' + encodeURIComponent(deck.slides[cur].id), '_blank');
  };
  $('#offline').onclick = function () { window.SlidesExport.offline(deck, base(), './'); };
  document.querySelectorAll('.tabs [role=tab]').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('.tabs [role=tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      $('#form').hidden = b.dataset.tab !== 'form'; $('#json-pane').hidden = b.dataset.tab !== 'json';
    };
  });
  $('#json-apply').onclick = function () {
    try { var o = JSON.parse($('#json').value); if (!o.template) throw new Error('"template" is required'); snapshot(); deck.slides[cur] = o; changed(); }
    catch (e) { $('#json-err').textContent = t('invalidJson') + ': ' + e.message; }
  };
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { if (typing) return; e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (!typing && (e.key === 'ArrowDown' || e.key === 'PageDown')) { e.preventDefault(); select(cur + 1); }
    else if (!typing && (e.key === 'ArrowUp' || e.key === 'PageUp')) { e.preventDefault(); select(cur - 1); }
    else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); dup(); }
  });
  window.addEventListener('resize', function () { fit(); scaleThumbs(document); });
  new MutationObserver(function () { scaleThumbs($('#slides')); }).observe($('#slides'), { childList: true });
  load().catch(function (e) { alert(e.message); });
})();
