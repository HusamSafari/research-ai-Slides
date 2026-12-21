/* Slides — library homepage: lists decks from decks/registry.json, grouped by
   subject, filterable by category and searchable. */
(function () {
  'use strict';
  var I = window.Slidesi18n, t = I.t, R = window.SlideRender;
  var all = [], cat = '';

  function applyLang() {
    document.documentElement.lang = I.lang; document.documentElement.dir = I.dir();
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
    document.getElementById('q').placeholder = t('search');
    document.title = 'MBA Slides — ' + t('library');
  }

  // last change of the deck: when, and which slide (from decks/registry.json → lastChange)
  var ACT = { added: 'logAdded', edited: 'logEdited', removed: 'logRemoved' };
  function when(iso) {
    try { return new Date(iso).toLocaleString(I.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; }
  }
  function changeLine(d) {
    var c = d.lastChange, href = 'changes.html?deck=' + encodeURIComponent(d.slug);
    if (!c) return d.updated ? '<div class="deck-change"><span>' + t('lastChange') + ': ' + R.esc(d.updated) + '</span></div>' : '';
    var slide = (c.n ? t('slideN') + ' ' + c.n + ' · ' : '') + R.esc(c.title) + (c.count > 1 ? ' <em>+' + (c.count - 1) + '</em>' : '');
    return '<div class="deck-change">' +
      '<div class="dc-row"><span class="dc-k">' + t('lastChange') + '</span><time datetime="' + R.esc(c.date) + '">' + R.esc(when(c.date)) + '</time></div>' +
      '<div class="dc-row"><span class="dc-tag dc-' + R.esc(c.action) + '">' + t(ACT[c.action]) + '</span>' +
        (c.action === 'removed' ? '<span class="dc-slide">' + slide + '</span>' : '<a class="dc-slide" href="decks/' + encodeURIComponent(d.slug) + '/#/' + encodeURIComponent(c.slide) + '">' + slide + '</a>') + '</div>' +
      '<a class="dc-log" href="' + href + '">' + t('changes') + ' (' + (d.changes || 0) + ') ←</a></div>';
  }

  function card(d) {
    var thumb = d.thumbnail
      ? '<img src="' + R.esc(d.thumbnail) + '" alt="" loading="lazy">'
      : '<div class="thumb-live" data-slug="' + R.esc(d.slug) + '"></div>';
    return '<article class="deck-card" dir="' + R.esc(d.dir) + '" lang="' + R.esc(d.lang) + '">' +
      '<a class="deck-thumb" href="decks/' + encodeURIComponent(d.slug) + '/" aria-label="' + R.esc(d.title) + '">' + thumb +
        '<span class="deck-count">' + d.slides + ' ' + t('slides') + '</span></a>' +
      '<div class="deck-body">' +
        (d.category ? '<span class="deck-cat">' + R.esc(d.category) + '</span>' : '') +
        '<h3><a href="decks/' + encodeURIComponent(d.slug) + '/">' + R.esc(d.title) + '</a></h3>' +
        '<p>' + R.esc(d.description) + '</p>' +
        '<div class="deck-actions">' +
          '<a class="btn" href="decks/' + encodeURIComponent(d.slug) + '/">' + t('open') + '</a>' +
          '<a class="btn ghost" href="editor.html?deck=' + encodeURIComponent(d.slug) + '">' + t('edit') + '</a>' +
          '<span class="deck-meta">' + (d.lang === 'ar' ? 'AR · RTL' : 'EN · LTR') + '</span>' +
        '</div>' + changeLine(d) + '</div></article>';
  }

  function render() {
    var q = document.getElementById('q').value.trim().toLowerCase();
    var list = all.filter(function (d) {
      if (cat && d.category !== cat) return false;
      if (!q) return true;
      return [d.title, d.description, d.subject, d.category].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var bySubject = {};
    list.forEach(function (d) { (bySubject[d.subject || '—'] = bySubject[d.subject || '—'] || []).push(d); });
    var html = Object.keys(bySubject).map(function (s) {
      return '<section class="subject"><h2>' + R.esc(s) + '</h2><div class="deck-grid">' + bySubject[s].map(card).join('') + '</div></section>';
    }).join('');
    document.getElementById('groups').innerHTML = html || '<p class="empty">' + t('empty') + '</p>';
    liveThumbs();
  }

  function chips() {
    var cats = [];
    all.forEach(function (d) { if (d.category && cats.indexOf(d.category) < 0) cats.push(d.category); });
    var el = document.getElementById('chips');
    el.innerHTML = ['<button type="button" role="tab" data-c="" aria-selected="' + (!cat) + '">' + t('all') + '</button>']
      .concat(cats.map(function (c) { return '<button type="button" role="tab" data-c="' + R.esc(c) + '" aria-selected="' + (cat === c) + '">' + R.esc(c) + '</button>'; })).join('');
    el.querySelectorAll('button').forEach(function (b) { b.onclick = function () { cat = b.dataset.c; chips(); render(); }; });
  }

  // When a deck has no thumbnail image, render its first slide live.
  function liveThumbs() {
    document.querySelectorAll('.thumb-live:empty').forEach(function (el) {
      var slug = el.dataset.slug;
      fetch('decks/' + encodeURIComponent(slug) + '/deck.json').then(function (r) { return r.json(); }).then(function (deck) {
        var c = document.createElement('div');
        c.className = 'thumb-canvas sl'; c.dir = deck.dir || 'rtl';
        c.innerHTML = R.sectionHTML(deck.slides[0], { deck: deck, index: 0, base: 'decks/' + slug + '/', root: '' }, { inert: true }).replace(/<aside class="notes">[\s\S]*?<\/aside>/, '');
        el.appendChild(c);
        var fit = function () { c.style.transform = 'scale(' + (el.clientWidth / 1280) + ')'; };
        fit(); window.addEventListener('resize', fit);
      }).catch(function () {});
    });
  }

  document.getElementById('lang-switch').onclick = function () { I.set(I.lang === 'ar' ? 'en' : 'ar'); applyLang(); chips(); render(); };
  document.getElementById('q').addEventListener('input', render);
  applyLang();
  fetch('decks/registry.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (reg) {
    all = reg.decks || []; chips(); render();
  }).catch(function (e) { document.getElementById('groups').innerHTML = '<p class="empty">' + R.esc(e.message) + '</p>'; });
})();
