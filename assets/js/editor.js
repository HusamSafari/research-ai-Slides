/* Slides — browser editor for HTML slides.
   Each slide is HTML + CSS + JavaScript; the preview runs it live in a sandbox.
   Work is kept as a local draft (localStorage). GitHub stays the source of truth:
   "Publish" copies deck.json and opens the right file on GitHub. No credentials here. */
(function () {
  'use strict';
  var R = window.SlideRender, I = window.Slidesi18n, t = I.t;
  var SITE = window.SLIDES_SITE || { repo: '', branch: 'main' };
  var params = new URLSearchParams(location.search);
  var deck, published = null, history = null, editMode = I.store('slides.editMode') !== '0', cur = 0, undoStack = [], redoStack = [], saveTimer, previewTimer, tab = 'html';

  function $(s) { return document.querySelector(s); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function key() { return 'slides.draft.' + deck.slug; }
  function base() { return 'decks/' + encodeURIComponent(deck.slug) + '/'; }
  function ctx(i) { return { deck: deck, index: i, base: base(), root: '' }; }
  function status(msg) { var s = $('#status'); s.textContent = msg; clearTimeout(s._t); s._t = setTimeout(function () { s.textContent = ''; }, 2200); }

  // ---------- persistence & history ----------
  function snapshot() { undoStack.push(JSON.stringify(deck)); if (undoStack.length > 150) undoStack.shift(); redoStack = []; }
  function save(forceVer, now) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      deck.updated = new Date().toISOString().slice(0, 10);
      lastSavedAt = Date.now(); updLast(); vadd(deck, '', forceVer); updChips(); bkWrite();
      I.store(key(), JSON.stringify(deck)); if (published) I.store('slides.base.' + deck.slug, sig(published)); status(t('saved'));
    }, now ? 0 : 400);
  }


  // ---------- unpublished-changes chip ----------
  function strip(d) { var c = clone(d); delete c.updated; return c; }
  function isUnpub() { return !!published && sig(strip(deck)) !== sig(strip(published)); }
  function updChips() {
    var u = $('#unpub'); if (!u) return;
    u.hidden = !published; var dirty = isUnpub();
    u.className = 'chip ' + (dirty ? 'warn' : 'ok'); u.textContent = dirty ? t('unpub') : t('unpubOk'); u.title = dirty ? t('unpubTip') : '';
  }
  $('#unpub').onclick = function () { if (isUnpub()) publish(); };

  // ---------- backup folder on the computer (File System Access API; Chrome / Edge) ----------
  var bkHandle = null, bkLast = 0, BKMS = 5 * 60 * 1000;
  function bdb() { return new Promise(function (ok, no) { var r = indexedDB.open('slides-backup', 1); r.onupgradeneeded = function () { r.result.createObjectStore('h'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
  function bget() { return bdb().then(function (db) { return new Promise(function (ok) { var q = db.transaction('h').objectStore('h').get('dir'); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }, function () { return null; }); }
  function bput(h) { return bdb().then(function (db) { db.transaction('h', 'readwrite').objectStore('h').put(h, 'dir'); }); }
  function bkChip(state) { var b = $('#bk'); if (!window.showDirectoryPicker) { b.hidden = true; return; } b.hidden = false; b.className = 'chip' + (state === 'on' ? ' ok' : ' warn'); b.textContent = state === 'on' ? t('bkOn') : t('bkNeed'); }
  function bkWrite(force) {
    if (!bkHandle || (!force && Date.now() - bkLast < BKMS)) return Promise.resolve();
    bkLast = Date.now(); var d = new Date(), z = function (n) { return ('0' + n).slice(-2); };
    var name = deck.slug + '-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + '.json';
    return bkHandle.getFileHandle(name, { create: true }).then(function (fh) { return fh.createWritable(); })
      .then(function (w) { return w.write(JSON.stringify(deck, null, 2) + '\n').then(function () { return w.close(); }); })
      .then(function () { status(t('bkSaved') + ': ' + name); }, function () { bkChip('need'); bkHandle = null; });
  }
  function bkInit() {
    bkChip('need'); if (!window.showDirectoryPicker) return;
    bget().then(function (h) { if (!h) return; h.queryPermission({ mode: 'readwrite' }).then(function (p) { if (p === 'granted') { bkHandle = h; bkChip('on'); } }); });
  }
  $('#bk').onclick = function () {
    var go = function (h) { bkHandle = h; bkChip('on'); bkWrite(true); };
    bget().then(function (h) {
      if (h) return h.requestPermission({ mode: 'readwrite' }).then(function (p) { if (p === 'granted') go(h); else return pick(); });
      return pick();
    });
    function pick() { return window.showDirectoryPicker({ mode: 'readwrite' }).then(function (h) { bput(h); go(h); }, function () {}); }
  };

  // ---------- data table: one value, every slide that shows it ----------
  function applyData(k) {
    var v = R.esc(String((deck.data[k] || {}).value || '')), re = new RegExp('(<span[^>]*data-k="' + k + '"[^>]*>)[^<]*(</span>)', 'g'), n = 0;
    deck.slides.forEach(function (s) { if (s.html && s.html.indexOf('data-k="' + k + '"') >= 0) s.html = s.html.replace(re, function (m, a, b) { n++; return a + v + b; }); });
    return n;
  }
  function countData(k) { var n = 0; deck.slides.forEach(function (s) { n += (String(s.html || '').split('data-k="' + k + '"').length - 1); }); return n; }
  function openData() {
    var box = $('#data-list'); box.innerHTML = '';
    var keys = Object.keys(deck.data || {});
    if (!keys.length) box.textContent = t('verEmpty');
    keys.forEach(function (k) {
      var row = el('div', { class: 'data-row' }), inp = el('input', { type: 'text', value: String(deck.data[k].value) });
      var info = el('small', { text: t('dataIn') + ' ' + countData(k) + ' ' + t('dataPlaces') });
      inp.addEventListener('focus', snapshot);
      inp.addEventListener('input', function () { deck.data[k].value = inp.value; applyData(k); changed(true); });
      row.appendChild(el('div', {}, [el('b', { text: deck.data[k].label || k }), el('br'), info])); row.appendChild(inp); row.appendChild(el('code', { text: k }));
      box.appendChild(row);
    });
    $('#data-dlg').showModal();
  }
  $('#datab').onclick = openData;

  // ---------- save straight to the GitHub repository (token typed by you, kept in this tab only) ----------
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(b) { return decodeURIComponent(escape(atob(b.replace(/\n/g, '')))); }
  function ghSave(token) {
    var path = 'decks/' + deck.slug + '/deck.json', api = 'https://api.github.com/repos/' + SITE.repo + '/contents/' + path, H = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    return fetch(api + '?ref=' + SITE.branch, { headers: H, cache: 'no-store' }).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error('GitHub ' + r.status); return r.json(); }).then(function (cur) {
      if (cur && published && sig(strip(JSON.parse(unb64(cur.content)))) !== sig(strip(published))) { alert(t('ghChanged')); return null; }
      var body = { message: 'Edit "' + deck.title + '" from the editor (' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ')', branch: SITE.branch, content: b64(JSON.stringify(deck, null, 2) + '\n') };
      if (cur) body.sha = cur.sha;
      return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(body) }).then(function (r) {
        if (!r.ok) return r.text().then(function (x) { throw new Error('GitHub ' + r.status + ' ' + x.slice(0, 120)); });
        published = clone(deck); I.store('slides.base.' + deck.slug, sig(published)); updChips(); status(t('ghSaved')); alert(t('ghSaved')); return true;
      });
    }).catch(function (e) { alert(t('ghFail') + ': ' + e.message); });
  }

  // ---------- saved versions (IndexedDB, this browser) ----------
  var VMAX = 40, verSeq = 0, lastVerAt = 0, lastVerId = null;
  function vdb() {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) return no();
      var r = indexedDB.open('slides-versions', 1);
      r.onupgradeneeded = function () { var st = r.result.createObjectStore('v', { keyPath: 'id', autoIncrement: true }); st.createIndex('slug', 'slug'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = no;
    });
  }
  function vlist(slug) {
    return vdb().then(function (db) { return new Promise(function (ok) {
      var out = [], q = db.transaction('v').objectStore('v').index('slug').openCursor(IDBKeyRange.only(slug));
      q.onsuccess = function () { var c = q.result; if (c) { out.push(c.value); c.continue(); } else ok(out.sort(function (a, b) { return b.id - a.id; })); };
      q.onerror = function () { ok([]); };
    }); }, function () { return []; });
  }
  // add a version; "soon" saves within 20 s of the previous one replace it, so typing doesn't flood the list
  function vadd(data, label, force) {
    var slug = deck.slug, now = Date.now(), replace = !force && lastVerId && now - lastVerAt < 20000;
    return vdb().then(function (db) {
      var rec = { slug: slug, at: now, label: label || '', slides: (data.slides || []).length, json: JSON.stringify(data) };
      if (replace) rec.id = lastVerId;
      var tx = db.transaction('v', 'readwrite'), st = tx.objectStore('v'), rq = st.put(rec);
      rq.onsuccess = function () { lastVerId = rq.result; if (!replace) lastVerAt = now; lastVerTime = now; };
      tx.oncomplete = function () { vlist(slug).then(function (l) { l.slice(VMAX).forEach(function (o) { var t2 = db.transaction('v', 'readwrite'); t2.objectStore('v').delete(o.id); }); updLast(l.length); }); };
    }, function () {});
  }
  function fmtTime(ms) { var d = new Date(ms); return d.toLocaleDateString(I.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString(I.lang === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  var lastSavedAt = null;
  var lastVerTime = null;
  function updLast(n) {
    var e = $('#lastsave'), v = $('#lastver'); if (!e) return; if (n != null) updLast.n = n; n = updLast.n;
    e.innerHTML = lastSavedAt ? t('savedAt') + ': <b>' + fmtTime(lastSavedAt) + '</b>' : t('notSaved');
    if (v) v.innerHTML = lastSavedAt ? t('lastVer') + ': <b>' + fmtTime(lastVerTime || lastSavedAt) + '</b>' + (n ? ' (' + t('verNo') + ' ' + n + ')' : '') : '';
  }
  function openVersions() {
    vlist(deck.slug).then(function (list) {
      var ol = $('#ver-list'); ol.innerHTML = '';
      if (!list.length) ol.innerHTML = '<li>' + t('verEmpty') + '</li>';
      list.forEach(function (v, i) {
        var li = el('li', { class: i === 0 ? 'cur' : '' }, [
          el('div', { class: 'vi' }, [el('b', { text: t('verNo') + ' ' + (list.length - i) + (i === 0 ? ' — ' + t('verCurrent') : '') }), el('small', { text: fmtTime(v.at) + ' · ' + v.slides + ' ' + t('verSlides') + (v.label ? ' · ' + v.label : '') })]),
          i === 0 ? null : el('button', { class: 'btn sm', type: 'button', text: t('verRestore'), onclick: function () { restoreVersion(v); $('#ver-dlg').close(); } })
        ]);
        ol.appendChild(li);
      });
      $('#ver-dlg').showModal();
    });
  }
  function restoreVersion(v) {
    vadd(deck, t('verBeforeRestore'), true);
    snapshot(); deck = JSON.parse(v.json); cur = Math.min(cur, deck.slides.length - 1);
    renderAll(); save(true); status(t('verRestored'));
  }
  $('#versions').onclick = openVersions;
  function changed(full) { save(); if (full) renderAll(); else { schedulePreview(); renderListItem(cur); } }
  function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(deck)); deck = JSON.parse(undoStack.pop()); cur = Math.min(cur, deck.slides.length - 1); save(); renderAll(); }
  function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(deck)); deck = JSON.parse(redoStack.pop()); save(); renderAll(); }

  function blankSlide(id) { var s = clone(R.NEW_SLIDE); s.id = id; if (deck && deck.lang === 'en') { s.html = s.html.replace('عنوان الشريحة', 'Slide title').replace('اكتب HTML هنا، أو ألصق صفحة HTML كاملة.', 'Write HTML here, or paste a complete HTML page.'); } return s; }
  function newDeck() {
    var ar = I.lang === 'ar';
    deck = { slug: 'new-deck-' + Date.now().toString(36).slice(-4), title: ar ? 'عرض جديد' : 'New presentation', description: '', subject: '', category: '',
      lang: ar ? 'ar' : 'en', dir: ar ? 'rtl' : 'ltr', transition: 'slide', head: '', slides: [] };
    deck.slides.push(blankSlide('slide-1'));
    return deck;
  }
  function sig(d) { var x = JSON.stringify(d), h = 5381; for (var i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return String(h); }
  function load() {
    var slug = params.get('deck');
    if (params.get('new') || !slug) { newDeck(); save(); renderAll(); return Promise.resolve(); }
    return fetch('decks/' + encodeURIComponent(slug) + '/deck.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { published = d; }, function () { published = null; })
      .then(function () { return fetch('decks/' + encodeURIComponent(slug) + '/history.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (h) { history = h; }, function () {}); })
      .then(function () {
        var draft = I.store('slides.draft.' + slug);
        // The published deck changed since this draft was started: the draft would hide the new version.
        if (draft && published && I.store('slides.base.' + slug) !== sig(published)) {
          if (confirm(t('draftStale'))) { I.store('slides.draft.bak.' + slug, draft); deck = JSON.parse(draft); vadd(deck, t('verBefore'), true); I.store('slides.draft.' + slug, ''); draft = ''; }
          else I.store('slides.base.' + slug, sig(published));
        }
        deck = draft ? JSON.parse(draft) : (published ? clone(published) : Object.assign(newDeck(), { slug: slug }));
        deck.slides = deck.slides && deck.slides.length ? deck.slides : [blankSlide('slide-1')];
        renderAll(); status(draft ? t('draft') : t('published'));
        updChips(); bkInit(); updLast(0);
        vlist(deck.slug).then(function (l) {
          if (l.length) { lastSavedAt = l[0].at; lastVerTime = l[0].at; lastVerId = l[0].id; lastVerAt = 0; updLast(l.length); }
          else if (draft) vadd(deck, t('verStart'), true).then(function () { lastSavedAt = Date.now(); updLast(1); });
        });
      });
  }

  // ---------- rendering ----------
  function applyLang() {
    document.documentElement.lang = I.lang; document.documentElement.dir = I.dir();
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
    document.querySelectorAll('[data-tt]').forEach(function (e) { e.title = t(e.dataset.tt); });
  }
  function renderAll() {
    $('#deck-title').textContent = deck.title + '  ·  ' + deck.slug; document.title = deck.title + ' — MBA Slides';
    renderList(); renderPreview(); renderPanel();
  }
  function thumb(i) {
    var box = el('div', { class: 'ed-thumb' });
    var c = el('div', { class: 'thumb-canvas sl', dir: deck.dir });
    c.innerHTML = R.slideHTML(deck.slides[i], ctx(i), { inert: true });
    box.appendChild(c);
    requestAnimationFrame(function () { c.style.transform = 'scale(' + (box.clientWidth / 1280) + ')'; });
    return box;
  }
  var dragFrom = null;
  function listItem(i) {
    var s = deck.slides[i];
    var li = el('li', { class: i === cur ? 'active' : '', draggable: 'true', tabindex: '0', 'data-i': i,
      onclick: function () { select(i); },
      onkeydown: function (e) { if (e.key === 'Enter') select(i); },
      ondragstart: function (e) { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); li.classList.add('dragging'); },
      ondragend: function () { li.classList.remove('dragging'); },
      ondragover: function (e) { e.preventDefault(); li.classList.add('over'); },
      ondragleave: function () { li.classList.remove('over'); },
      ondrop: function (e) { e.preventDefault(); li.classList.remove('over'); if (dragFrom != null && dragFrom !== i) move(dragFrom, i); dragFrom = null; }
    }, [el('span', { class: 'ed-num', text: String(i + 1) }), thumb(i), el('span', { class: 'ed-cap', text: R.plainTitle(s) || s.id })]);
    return li;
  }
  function renderList() {
    var ol = $('#slides'); ol.innerHTML = '';
    deck.slides.forEach(function (s, i) { ol.appendChild(listItem(i)); });
    $('#pos').textContent = (cur + 1) + ' / ' + deck.slides.length;
  }
  var thumbTimer;
  function renderListItem(i) {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(function () { var old = document.querySelector('.ed-slides > li[data-i="' + i + '"]'); if (old) old.replaceWith(listItem(i)); }, 900);
  }
  function renderPreview() {
    var c = $('#canvas'); c.setAttribute('dir', deck.dir || 'rtl');
    fmtShow && fmtShow(null);
    c.innerHTML = deck.slides[cur] ? R.slideHTML(deck.slides[cur], Object.assign(ctx(cur), { editText: true })) : '';
    var f = c.querySelector('iframe'); if (f) f.addEventListener('load', function () { f.contentWindow.postMessage({ slidesEditMode: editMode }, '*'); });
    fit();
  }
  function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(renderPreview, 350); }
  function fit() {
    var w = $('#canvas-wrap'), c = $('#canvas');
    var k = Math.min((w.clientWidth - 24) / 1280, (w.clientHeight - 24) / 720);
    k = Math.max(k, 0.1);
    c.style.transform = 'scale(' + k + ')';
    c.style.left = ((w.clientWidth - 1280 * k) / 2) + 'px'; c.style.top = ((w.clientHeight - 720 * k) / 2) + 'px';
  }
  var HINT = {
    html: function () { return t('hintHtml'); }, css: function () { return t('hintCss'); }, js: function () { return t('hintJs'); }
  };
  function renderPanel() {
    var s = deck.slides[cur]; if (!s) return;
    document.querySelectorAll('.tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === tab); });
    $('#code-pane').hidden = tab === 'info'; $('#info').hidden = tab !== 'info';
    if (tab !== 'info') { $('#code').value = s[tab] || ''; $('#code-hint').textContent = HINT[tab](); }
    $('#f-title').value = s.title || ''; $('#f-id').value = s.id || ''; $('#f-transition').value = s.transition || ''; $('#f-notes').value = s.notes || '';
    renderSlideLog(s);
  }
  function select(i) {
    cur = Math.max(0, Math.min(deck.slides.length - 1, i));
    document.querySelectorAll('.ed-slides > li').forEach(function (li) { li.classList.toggle('active', +li.dataset.i === cur); });
    $('#pos').textContent = (cur + 1) + ' / ' + deck.slides.length;
    renderPreview(); renderPanel();
    var a = document.querySelector('.ed-slides > li.active'); if (a) a.scrollIntoView({ block: 'nearest' });
  }


  // ---------- per-slide change log (decks/<slug>/history.json, written by `node tools/slides.mjs sync`) ----------
  var ACT = { added: 'logAdded', edited: 'logEdited', removed: 'logRemoved' };
  function when(iso) {
    try { return new Date(iso).toLocaleString(I.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; }
  }
  function renderSlideLog(s) {
    var box = $('#slide-log'); if (!box) return;
    var rows = [];
    ((history && history.entries) || []).forEach(function (e) {
      e.changes.forEach(function (c) { if (c.slide === s.id) rows.push('<li><b>' + t(ACT[c.action]) + '</b> · ' + R.esc(when(e.date)) + (e.note ? '<br><span>' + R.esc(e.note) + '</span>' : '') + '</li>'); });
    });
    box.innerHTML = rows.length ? '<ol>' + rows.join('') + '</ol>' : '<p>' + t('logNone') + '</p>';
  }

  // ---------- click a text in the preview to change it ----------
  var SKIP = { SCRIPT: 1, STYLE: 1, TEMPLATE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  function textNodes(root) {
    var out = [], w = document.createTreeWalker(root, 4, { acceptNode: function (n) {
      if (!/\S/.test(n.data)) return 2;
      for (var p = n.parentNode; p && p !== root; p = p.parentNode) if (SKIP[p.nodeName]) return 2;
      return 1;
    } }), n;
    while ((n = w.nextNode())) out.push(n);
    return out;
  }
  function count(hay, needle) { var n = 0, i = 0; while (needle && (i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; } return n; }
  function jsSafe(v) { return v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n'); }
  function applyTextEdit(d) {
    var s = deck.slides[cur]; if (!s) return;
    var before = JSON.stringify(deck), ok = false;
    if (d.i != null) {
      var tpl = document.createElement('template'); tpl.innerHTML = s.html || '';
      var n = textNodes(tpl.content)[d.i];
      if (n && n.data.trim() === d.old) {
        var lead = n.data.match(/^\s*/)[0], trail = n.data.match(/\s*$/)[0];
        n.data = lead + d.text + trail; s.html = tpl.innerHTML; ok = true;
      }
    }
    if (!ok && count(s.html || '', d.old) === 1) { s.html = s.html.replace(d.old, d.text); ok = true; }
    if (!ok && count(s.js || '', d.old) === 1) { s.js = s.js.replace(d.old, jsSafe(d.text)); ok = true; }
    if (!ok && count(deck.head || '', d.old) === 1) { deck.head = deck.head.replace(d.old, d.text); ok = true; }
    if (!ok) { status(t('textNotFound')); renderPreview(); return; }
    undoStack.push(before); redoStack = [];
    save(); renderListItem(cur);
    if (tab !== 'info') $('#code').value = s[tab] || '';
    status(t('textSaved'));
  }
  window.addEventListener('message', function (e) {
    var f = document.querySelector('#canvas iframe');
    if (!f || e.source !== f.contentWindow || !e.data || !e.data.slidesTextEdit) return;
    applyTextEdit(e.data.slidesTextEdit);
  });

  // ---------- toolbar: insert text / image / attachment / number, and format the selected element ----------
  var fmt = $('#fmt'), fmtSel = null;
  function fmtFrame() { var f = document.querySelector('#canvas iframe'); return f && f.contentWindow; }
  function fmtSend(prop, value) { var w = fmtFrame(); if (w) w.postMessage({ slidesFmt: { prop: prop, value: value } }, '*'); }
  function fmtShow(d) {
    fmtSel = d; fmt.classList.toggle('nosel', !d);
    if (!d) { $('#fmt-tag').textContent = '—'; return; }
    $('#fmt-tag').textContent = d.tag.toLowerCase();
    var p = d.props; $('#fmt-size').value = d.tag === 'IMG' ? p.width : Math.round(p.fontSize);
    $('#fmt-color').value = p.color; $('#sw-color').style.background = p.color;
    $('#fmt-bg').value = p.bg || '#ffffff'; $('#sw-bg').style.background = p.bg || 'transparent';
    $('#fmt-bold').classList.toggle('on', p.bold); $('#fmt-italic').classList.toggle('on', p.italic);
    var fam = p.fontFamily.toLowerCase(), sel = $('#fmt-font'), best = '';
    Array.prototype.forEach.call(sel.options, function (o) { var first = o.value.split(',')[0].replace(/['"]/g, '').toLowerCase(); if (fam.indexOf(first) === 0) best = o.value; });
    sel.value = best || sel.options[0].value;
    document.querySelectorAll('#fmt [data-al]').forEach(function (b) { var a = p.align; b.classList.toggle('on', b.dataset.al === a || (a === 'start' && b.dataset.al === ((deck.dir || 'rtl') === 'rtl' ? 'right' : 'left'))); });
  }
  function sizeProp() { return fmtSel && fmtSel.tag === 'IMG' ? 'width' : 'fontSize'; }
  function bumpSize(dir) {
    var cur0 = +$('#fmt-size').value || 16, v = sizeProp() === 'width' ? Math.max(20, Math.round(cur0 * (dir > 0 ? 1.1 : 0.9))) : Math.max(6, cur0 + 2 * dir);
    $('#fmt-size').value = v; fmtSend(sizeProp(), v + 'px'); if (sizeProp() === 'width') fmtSend('height', 'auto');
  }
  $('#fmt-minus').onclick = function () { bumpSize(-1); };
  $('#fmt-plus').onclick = function () { bumpSize(1); };
  $('#fmt-size').onchange = function () { var v = Math.max(6, +this.value || 16); fmtSend(sizeProp(), v + 'px'); if (sizeProp() === 'width') fmtSend('height', 'auto'); };
  $('#fmt-font').onchange = function () { fmtSend('fontFamily', this.value); };
  $('#fmt-color').oninput = function () { $('#sw-color').style.background = this.value; fmtSend('color', this.value); };
  $('#fmt-bg').oninput = function () { $('#sw-bg').style.background = this.value; fmtSend('backgroundColor', this.value); };
  $('#fmt-bold').onclick = function () { fmtSend('fontWeight', this.classList.contains('on') ? '400' : '700'); };
  $('#fmt-italic').onclick = function () { fmtSend('fontStyle', this.classList.contains('on') ? 'normal' : 'italic'); };
  document.querySelectorAll('#fmt [data-al]').forEach(function (b) { b.onclick = function () { fmtSend('textAlign', b.dataset.al); }; });
  $('#fmt-parent').onclick = function () { var w = fmtFrame(); if (w) w.postMessage({ slidesSelectParent: 1 }, '*'); };
  $('#fmt-reset').onclick = function () { fmtSend('__reset'); };
  $('#fmt-del').onclick = function () { var w = fmtFrame(); if (w && fmtSel) w.postMessage({ slidesRemove: 1 }, '*'); };
  $('#fmt-close').onclick = function () { var w = fmtFrame(); if (w) w.postMessage({ slidesDeselect: 1 }, '*'); fmtShow(null); };
  var CSSNAME = { width: 'width', height: 'height', fontSize: 'font-size', color: 'color', fontFamily: 'font-family', fontWeight: 'font-weight', fontStyle: 'font-style', textAlign: 'text-align', backgroundColor: 'background-color', translate: 'translate' };
  function parseSlide(s) {
    var html = s.html || '', full = /^\s*(<!doctype|<html[\s>])/i.test(html);
    return { full: full, doc: new DOMParser().parseFromString(full ? html : '<!DOCTYPE html><html><body>' + html + '</body></html>', 'text/html') };
  }
  function serial(s, P) { s.html = P.full ? '<!DOCTYPE html>\n' + P.doc.documentElement.outerHTML : P.doc.body.innerHTML; }
  function commit(before, msgKey) { undoStack.push(before); redoStack = []; save(); renderListItem(cur); if (tab === 'html') $('#code').value = deck.slides[cur].html || ''; status(t(msgKey)); }
  function applyStyleEdit(d) {
    var s = deck.slides[cur]; if (!s || !CSSNAME[d.prop]) return;
    var P = parseSlide(s), el = P.doc.body.querySelectorAll('*')[d.i];
    if (!el || el.tagName !== d.tag) { status(t('fmtNotFound')); renderPreview(); return; }
    var before = JSON.stringify(deck);
    if (d.value) el.style.setProperty(CSSNAME[d.prop], d.value); else el.style.removeProperty(CSSNAME[d.prop]);
    if (!el.getAttribute('style')) el.removeAttribute('style');
    serial(s, P); commit(before, 'fmtSaved');
  }
  function applyRemove(d) {
    var s = deck.slides[cur]; if (!s) return; var P = parseSlide(s), el = P.doc.body.querySelectorAll('*')[d.i];
    if (!el || el.tagName !== d.tag) { status(t('fmtNotFound')); renderPreview(); return; }
    var before = JSON.stringify(deck); el.remove(); serial(s, P); commit(before, 'insDeleted');
  }
  function applyInsert(html) {
    var s = deck.slides[cur]; if (!s) return; var before = JSON.stringify(deck);
    if (/^\s*(<!doctype|<html[\s>])/i.test(s.html || '')) { var k = s.html.lastIndexOf('</body>'); s.html = k >= 0 ? s.html.slice(0, k) + html + '\n' + s.html.slice(k) : s.html + html; }
    else s.html = (s.html || '') + '\n' + html;
    commit(before, 'insDone');
  }
  function sendInsert(html) { var w = fmtFrame(); if (w) w.postMessage({ slidesInsert: html }, '*'); }
  var POS = function (n) { return 'left:' + (360 + n * 70) + 'px;top:' + (250 + n * 60) + 'px'; }, insN = 0;
  $('#ins-text').onclick = function () { sendInsert('<div style="position:absolute;' + POS(insN++ % 6) + ';font-size:32px;color:#202124;white-space:nowrap">' + t('insNewText') + '</div>'); };
  $('#ins-num').onclick = function () { sendInsert('<div style="position:absolute;' + POS(insN++ % 6) + ';text-align:center"><div style="font-size:72px;font-weight:300;color:#1a73e8;line-height:1.1">123</div><div style="font-size:20px;color:#5f6368">' + t('insNumLabel') + '</div></div>'); };
  function readFile(f, max, cb) {
    if (f.size > max) { alert(t('insBig')); return; }
    var r = new FileReader(); r.onload = function () { cb(String(r.result)); }; r.readAsDataURL(f);
  }
  function insertImageFile(f) {
    readFile(f, 12 * 1048576, function (url) {
      var im = new Image(); im.onerror = function () { alert(t('insImgFail')); };
      im.onload = function () {
        var k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var out = /png|svg|gif|webp/.test(f.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86);
        sendInsert('<img src="' + out + '" alt="" style="position:absolute;' + POS(insN++ % 6) + ';width:' + Math.min(420, c.width) + 'px;height:auto;border-radius:8px">');
      };
      im.src = url;
    });
  }
  $('#ins-img').onclick = function () { $('#ins-img-file').click(); };
  $('#ins-img-file').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) insertImageFile(f); };
  $('#ins-file').onclick = function () { $('#ins-file-file').click(); };
  $('#ins-file-file').onchange = function (e) {
    var f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (/^image\//.test(f.type)) { insertImageFile(f); return; }
    readFile(f, 1.5 * 1048576, function (url) {
      var kb = f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB';
      sendInsert('<a href="' + url + '" download="' + R.esc(f.name) + '" style="position:absolute;' + POS(insN++ % 6) + ';display:inline-flex;gap:10px;align-items:center;padding:10px 18px;border-radius:999px;background:#f1f3f4;color:#1a56c4;font-size:20px;text-decoration:none">📎 ' + R.esc(f.name) + ' <small style="color:#5f6368;font-size:14px">' + kb + '</small></a>');
    });
  };
  window.addEventListener('message', function (e) {
    var f = fmtFrame(); if (!f || e.source !== f || !e.data) return;
    if ('slidesSelect' in e.data) fmtShow(e.data.slidesSelect);
    else if (e.data.slidesStyleEdit) applyStyleEdit(e.data.slidesStyleEdit);
    else if (e.data.slidesInserted) applyInsert(e.data.slidesInserted.html);
    else if (e.data.slidesRemoved) applyRemove(e.data.slidesRemoved);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && fmtSel && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) $('#fmt-close').click();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); }
  });
  function saveNow() { save(true, true); }
  $('#savenow').onclick = saveNow;
  fmtShow(null);
  // show / hide the side panels (remembered)
  function panels() {
    var b = document.querySelector('.ed-body'), hl = I.store('slides.hideList') === '1', hp = I.store('slides.hideProps') === '1';
    b.classList.toggle('hide-list', hl); b.classList.toggle('hide-props', hp);
    $('#tg-list').classList.toggle('on', !hl); $('#tg-props').classList.toggle('on', !hp);
    fit();
  }
  $('#tg-list').onclick = function () { I.store('slides.hideList', I.store('slides.hideList') === '1' ? '0' : '1'); panels(); };
  $('#tg-props').onclick = function () { I.store('slides.hideProps', I.store('slides.hideProps') === '1' ? '0' : '1'); panels(); };
  panels();

  function setEditMode(v) {
    editMode = v; I.store('slides.editMode', v ? '1' : '0');
    var b = $('#edit-mode'); if (b) { b.setAttribute('aria-pressed', v); b.classList.toggle('on', v); }
    var f = document.querySelector('#canvas iframe'); if (f) f.contentWindow.postMessage({ slidesEditMode: v }, '*');
  }

  // ---------- slide operations ----------
  function uid(b) { var id = b, n = 2; var ids = deck.slides.map(function (s) { return s.id; }); while (ids.indexOf(id) >= 0) id = b + '-' + n++; return id; }
  function add(slide) { snapshot(); deck.slides.splice(cur + 1, 0, slide || blankSlide(uid('slide-' + (deck.slides.length + 1)))); cur++; changed(true); }
  function dup() { snapshot(); var s = clone(deck.slides[cur]); s.id = uid(String(s.id).replace(/-\d+$/, '')); deck.slides.splice(cur + 1, 0, s); cur++; changed(true); }
  function del() { if (deck.slides.length <= 1 || !confirm(t('confirmDelete'))) return; snapshot(); deck.slides.splice(cur, 1); cur = Math.min(cur, deck.slides.length - 1); changed(true); }
  function move(from, to) { if (to < 0 || to >= deck.slides.length) return; snapshot(); var s = deck.slides.splice(from, 1)[0]; deck.slides.splice(to, 0, s); cur = to; changed(true); }
  function addHtmlFile(file) {
    var r = new FileReader();
    r.onload = function () {
      var html = String(r.result), m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
      add({ id: uid((file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'slide')), title: m ? m[1].trim() : file.name, html: html, css: '', js: '' });
    };
    r.readAsText(file);
  }

  // ---------- code editing ----------
  var code = $('#code'), typingSnap = false;
  code.addEventListener('input', function () {
    if (!typingSnap) { snapshot(); typingSnap = true; setTimeout(function () { typingSnap = false; }, 1500); }
    var s = deck.slides[cur]; if (code.value) s[tab] = code.value; else delete s[tab];
    changed(false);
  });
  code.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); var a = code.selectionStart, b = code.selectionEnd; code.setRangeText('  ', a, b, 'end'); code.dispatchEvent(new Event('input')); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); renderPreview(); }
  });
  function bindInfo(id, k, after) {
    var inp = $(id);
    inp.addEventListener('focus', snapshot);
    inp.addEventListener('input', function () { var s = deck.slides[cur]; if (inp.value) s[k] = inp.value; else delete s[k]; if (after) after(); changed(false); });
    inp.addEventListener('change', function () { renderListItem(cur); });
  }
  bindInfo('#f-title', 'title'); bindInfo('#f-id', 'id'); bindInfo('#f-transition', 'transition'); bindInfo('#f-notes', 'notes');
  document.querySelectorAll('.tabs [role=tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; renderPanel(); }; });

  // ---------- deck settings ----------
  var FIELDS = ['title', 'slug', 'description', 'subject', 'category', 'lang', 'transition', 'head'];
  function settings() { var f = $('#deck-form'); FIELDS.forEach(function (k) { f.elements[k].value = deck[k] || (k === 'transition' ? 'slide' : ''); }); $('#deck-dlg').showModal(); }
  $('#deck-dlg').addEventListener('close', function () {
    var v = $('#deck-dlg').returnValue, f = $('#deck-form');
    if (v === 'reset') { if (confirm(t('confirmDiscard'))) { try { localStorage.removeItem(key()); } catch (e) {} location.reload(); } return; }
    if (v !== 'ok') return;
    snapshot();
    var oldSlug = deck.slug;
    FIELDS.forEach(function (k) { deck[k] = k === 'head' ? f.elements[k].value : f.elements[k].value.trim(); });
    deck.dir = deck.lang === 'ar' ? 'rtl' : 'ltr';
    if (oldSlug !== deck.slug) { try { localStorage.removeItem('slides.draft.' + oldSlug); } catch (e) {} history.replaceState(null, '', '?deck=' + encodeURIComponent(deck.slug)); }
    changed(true);
  });

  // ---------- import / export / publish ----------
  function exportJson() { window.SlidesExport.save(deck.slug + '.deck.json', JSON.stringify(deck, null, 2) + '\n', 'application/json'); }
  function importJson(file) {
    var r = new FileReader();
    r.onload = function () {
      try { var d = JSON.parse(r.result); if (!d || !Array.isArray(d.slides) || !d.slug) throw new Error('deck.json needs "slug" and "slides"'); snapshot(); deck = d; cur = 0; changed(true); status(t('imported')); }
      catch (e) { alert(t('invalidJson') + ': ' + e.message); }
    };
    r.readAsText(file);
  }
  function publish() {
    var path = 'decks/' + deck.slug + '/deck.json', exists = !!published && published.slug === deck.slug, ar = I.lang === 'ar';
    var gh = SITE.repo ? 'https://github.com/' + SITE.repo + (exists ? '/edit/' + SITE.branch + '/' + path : '/new/' + SITE.branch + '?filename=' + encodeURIComponent(path)) : '';
    $('#publish-body').innerHTML = (ar
      ? '<ol><li>انسخ محتوى العرض (الزر بالأسفل) أو نزّل ملف JSON.</li><li>افتح الملف على GitHub والصق المحتوى مكان القديم، ثم اضغط <b>Commit changes</b>.</li><li>Cloudflare يعيد النشر تلقائيًا خلال دقيقة أو اثنتين.</li></ol><p class="muted">المحرر لا يحفظ أي كلمة مرور أو مفتاح؛ تسجيل الدخول يتم على GitHub نفسه.</p>'
      : '<ol><li>Copy the deck (button below) or download the JSON file.</li><li>Open the file on GitHub, paste over the old content and press <b>Commit changes</b>.</li><li>Cloudflare redeploys automatically within a minute or two.</li></ol><p class="muted">The editor stores no password or token; you sign in on GitHub itself.</p>') +
      '<p><code dir="ltr">' + R.esc(path) + '</code></p>';
    if (SITE.repo) {
      var tok = el('input', { type: 'password', placeholder: t('ghToken'), autocomplete: 'off', value: sessionStorage.getItem('slides.ghtoken') || '' });
      $('#publish-body').appendChild(el('div', { class: 'publish-acts' }, [el('p', { class: 'muted', text: t('ghHelp') }), tok,
        el('button', { type: 'button', class: 'btn', text: t('ghSave'), onclick: function () { if (!tok.value.trim()) { tok.focus(); return; } sessionStorage.setItem('slides.ghtoken', tok.value.trim()); ghSave(tok.value.trim()); } })]));
    }
    $('#publish-body').appendChild(el('div', { class: 'publish-acts' }, [
      el('button', { type: 'button', class: 'btn', text: ar ? 'نسخ JSON' : 'Copy JSON', onclick: function () { navigator.clipboard.writeText(JSON.stringify(deck, null, 2) + '\n').then(function () { status(ar ? 'تم النسخ' : 'Copied'); }); } }),
      el('button', { type: 'button', class: 'btn ghost', text: t('exportJson'), onclick: exportJson }),
      gh ? el('a', { class: 'btn ghost', href: gh, target: '_blank', rel: 'noopener', text: ar ? 'فتح على GitHub' : 'Open on GitHub' }) : null
    ]));
    $('#publish-dlg').showModal();
  }

  // ---------- wiring ----------
  applyLang();
  $('#add').onclick = function () { add(); };
  $('#add-file').onclick = function () { $('#html-file').click(); };
  $('#html-file').onchange = function (e) { [].forEach.call(e.target.files, addHtmlFile); e.target.value = ''; };
  $('#dup').onclick = dup; $('#del').onclick = del;
  $('#up').onclick = function () { move(cur, cur - 1); }; $('#down').onclick = function () { move(cur, cur + 1); };
  $('#prev').onclick = function () { select(cur - 1); }; $('#next').onclick = function () { select(cur + 1); };
  $('#rerun').onclick = renderPreview;
  $('#edit-mode').onclick = function () { setEditMode(!editMode); };
  setEditMode(editMode);
  $('#settings').onclick = settings; $('#deck-title').onclick = settings;
  $('#export').onclick = exportJson;
  $('#import').onclick = function () { $('#import-file').click(); };
  $('#import-file').onchange = function (e) { if (e.target.files[0]) importJson(e.target.files[0]); e.target.value = ''; };
  $('#publish').onclick = publish;
  $('#undo').onclick = undo; $('#redo').onclick = redo;
  $('#present').onclick = function () { I.store(key(), JSON.stringify(deck)); window.open('present.html?draft=' + encodeURIComponent(deck.slug) + '#/' + encodeURIComponent(deck.slides[cur].id), '_blank'); };
  // Download menu: PDF, PowerPoint, Google Slides (from the current draft), print, offline HTML
  $('#offline').onclick = function (e) {
    e.stopPropagation();
    window.SlidesDownload.menu(e.currentTarget, {
      deck: function () { return deck; }, base: base, root: '',
      print: function () { I.store(key(), JSON.stringify(deck)); window.open('present.html?draft=' + encodeURIComponent(deck.slug) + '&print-pdf&autoprint', '_blank'); },
      offline: function () { window.SlidesExport.offline(deck, base(), './'); }
    });
  };
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (!typing && (e.key === 'ArrowDown' || e.key === 'PageDown')) { e.preventDefault(); select(cur + 1); }
    else if (!typing && (e.key === 'ArrowUp' || e.key === 'PageUp')) { e.preventDefault(); select(cur - 1); }
    else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); dup(); }
  });
  window.addEventListener('resize', function () { fit(); document.querySelectorAll('.ed-thumb').forEach(function (b) { b.firstChild.style.transform = 'scale(' + (b.clientWidth / 1280) + ')'; }); });
  load().catch(function (e) { alert(e.message); });
})();
