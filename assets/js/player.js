/* Slides — presentation player.
   Loads a deck (deck.json, a local draft, or an inlined offline deck), renders it
   with SlideRender and runs it in Reveal.js. Adds a toolbar with contents,
   thumbnails, presenter mode, PDF export and offline download. */
(function () {
  'use strict';
  var R = window.SlideRender, I = window.Slidesi18n, t = I.t;
  var ROOT = window.SLIDES_ROOT || './';
  var OFFLINE = !!window.__SLIDES_OFFLINE__;
  var params = new URLSearchParams(location.search);
  var slug = window.SLIDES_DECK || params.get('deck') || params.get('draft');
  var isDraft = params.has('draft');
  var isPrint = /print-pdf/gi.test(location.search);
  var deck, base, revealDeck;

  function $(s, el) { return (el || document).querySelector(s); }
  function h(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === 'on') { for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]); } else e.setAttribute(k, attrs[k]); }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function fail(msg) {
    document.body.innerHTML = '<div class="player-msg" dir="' + I.dir() + '"><p>' + R.esc(msg) + '</p><a href="' + ROOT + 'index.html">' + t('home') + '</a></div>';
  }

  function loadDeck() {
    if (OFFLINE) return Promise.resolve(window.__SLIDES_OFFLINE__.deck);
    if (isDraft) {
      var d = I.store('slides.draft.' + slug);
      if (d) { try { return Promise.resolve(JSON.parse(d)); } catch (e) { /* fall through */ } }
    }
    if (!slug) return Promise.reject(new Error(t('notFound')));
    return fetch(ROOT + 'decks/' + encodeURIComponent(slug) + '/deck.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(t('notFound')); return r.json(); });
  }

  function build() {
    base = OFFLINE ? '' : ROOT + 'decks/' + encodeURIComponent(deck.slug || slug) + '/';
    var lang = deck.lang || 'ar', dir = deck.dir || (lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = R.plainTitle({ title: deck.title }) + ' — MBA Slides';
    var reveal = $('.reveal');
    reveal.classList.add('sl');
    reveal.setAttribute('dir', dir);
    $('.reveal .slides').innerHTML = R.deckHTML(deck, base, OFFLINE ? '' : ROOT);

    revealDeck = new Reveal(reveal, {
      width: 1280, height: 720, margin: 0.03, minScale: 0.1, maxScale: 2,
      hash: true, history: false, respondToHashChanges: true,
      rtl: dir === 'rtl', controls: true, controlsTutorial: false, progress: true,
      slideNumber: isPrint ? false : 'c/t', showSlideNumber: 'speaker',
      center: false, transition: deck.transition || 'slide', transitionSpeed: 'default',
      backgroundTransition: 'fade', touch: true, keyboard: true, overview: true,
      pdfMaxPagesPerSlide: 1, pdfSeparateFragments: false, fragments: true,
      plugins: window.RevealNotes ? [window.RevealNotes] : []
    });
    window.SlidesReveal = revealDeck;
    revealDeck.initialize().then(function () {
      document.body.dataset.ready = "1";
      if (isPrint) {
        document.body.classList.add('printing');
        if (params.has('autoprint')) setTimeout(function () { window.print(); }, 900);
        return;
      }
      slideStates();
      toolbar();
      revealDeck.addKeyBinding({ keyCode: 84, key: 'T', description: t('toc') }, toggleToc);
      revealDeck.addKeyBinding({ keyCode: 191, key: '?', description: t('help') }, function () { toast(t('keys'), 5000); });
    });
  }

  // ---------- tell each slide when it is shown / hidden (for animations) ----------
  function slideStates() {
    function tell(sec, state) {
      var f = sec && sec.querySelector('.slide-frame');
      if (f && f.contentWindow) f.contentWindow.postMessage({ slidesState: state }, '*');
    }
    document.querySelectorAll('.reveal .slide-frame').forEach(function (f) {
      f.addEventListener('load', function () { if (f.closest('section') === revealDeck.getCurrentSlide()) tell(f.closest('section'), 'enter'); });
    });
    revealDeck.on('slidechanged', function (e) { tell(e.previousSlide, 'leave'); tell(e.currentSlide, 'enter'); });
    tell(revealDeck.getCurrentSlide(), 'enter');
  }

  // ---------- toolbar ----------
  var ICON = {
    home: '<path d="M3 11 12 3l9 8M5 10v10h14V10"/>',
    toc: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    notes: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
    pdf: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 14h6M9 17h4"/>',
    dl: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    speaker: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M17 6c1.2 1.1 1.8 2.4 1.8 4s-.6 2.9-1.8 4M19.8 3.5C21.6 5.3 22.5 7.5 22.5 10s-.9 4.7-2.7 6.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'
  };
  function btn(name, label, fn) {
    return h('button', { type: 'button', class: 'tb-btn', title: label, 'aria-label': label, on: { click: fn } },
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>');
  }
  function toolbar() {
    var bar = h('nav', { class: 'player-bar', dir: I.dir(), 'aria-label': 'Presentation tools' });
    if (!OFFLINE) bar.appendChild(btn('home', t('home'), function () { location.href = ROOT + 'index.html'; }));
    bar.appendChild(btn('toc', t('toc') + ' (T)', toggleToc));
    bar.appendChild(btn('grid', t('overview') + ' (Esc)', function () { revealDeck.toggleOverview(); }));
    bar.appendChild(btn('full', t('fullscreen') + ' (F)', fullscreen));
    if (window.RevealNotes) bar.appendChild(btn('notes', t('notes') + ' (S)', function () { revealDeck.getPlugin('notes').open(); }));
    bar.appendChild(btn('link', t('copyLink'), copyLink));
    if (OFFLINE || !window.SlidesDownload) bar.appendChild(btn('pdf', t('pdf'), exportPdf));
    else bar.appendChild(btn('dl', t('download'), toggleDl));
    if (!OFFLINE && window.SlidesScript) bar.appendChild(btn('speaker', t('script'), toggleScript));
    if (!OFFLINE) bar.appendChild(btn('edit', t('edit'), function () { location.href = ROOT + 'editor.html?deck=' + encodeURIComponent(deck.slug || slug); }));
    var flags = countFlags();
    if (flags && !OFFLINE) {
      var fb = btn('flag', t('review') + ' (' + flags + ')', toggleReview); fb.classList.add('tb-flag');
      fb.appendChild(h('span', { class: 'tb-count' }, String(flags))); bar.appendChild(fb);
    }
    if (isDraft) bar.appendChild(h('span', { class: 'tb-badge' }, t('draftBadge')));
    document.body.appendChild(bar);
    var timer;
    function wake() { bar.classList.add('show'); clearTimeout(timer); timer = setTimeout(function () { if (!bar.matches(':hover')) bar.classList.remove('show'); }, 2600); }
    document.addEventListener('mousemove', wake); document.addEventListener('touchstart', wake, { passive: true }); wake();
  }
  // ---------- download menu: PDF, PowerPoint, Google Slides, print, offline HTML ----------
  var dlMenu;
  function toggleDl(e) {
    if (dlMenu) { dlMenu.remove(); dlMenu = null; return; }
    var site = window.SLIDES_SITE || {};
    var items = [
      ['pdf', t('dlPdf'), t('dlPdfHint'), function () { runDownload('pdf'); }],
      ['pptx', t('dlPptx'), t('dlPptxHint'), function () { runDownload('pptx'); }],
      ['gslides', t('dlGoogle'), site.googleClientId ? t('dlGoogleHint') : t('dlGoogleHintFile'), function () { runDownload('gslides'); }],
      ['print', t('dlPrint'), t('dlPrintHint'), exportPdf],
      ['html', t('offline'), t('dlHtmlHint'), function () { window.SlidesExport.offline(deck, base, ROOT); }]
    ];
    dlMenu = h('div', { class: 'dl-menu', dir: I.dir(), role: 'menu' });
    items.forEach(function (it) {
      var b = h('button', { type: 'button', role: 'menuitem', class: 'dl-item dl-' + it[0] }, '<b>' + it[1] + '</b><span>' + it[2] + '</span>');
      b.addEventListener('click', function () { dlMenu.remove(); dlMenu = null; it[3](); });
      dlMenu.appendChild(b);
    });
    document.body.appendChild(dlMenu);
    var r = e.currentTarget.getBoundingClientRect();
    dlMenu.style.top = (r.bottom + 8) + 'px';
    dlMenu.style.left = Math.max(8, Math.min(innerWidth - dlMenu.offsetWidth - 8, r.left + r.width / 2 - dlMenu.offsetWidth / 2)) + 'px';
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (dlMenu && !dlMenu.contains(ev.target)) { dlMenu.remove(); dlMenu = null; } document.removeEventListener('click', off); }); });
  }
  // ---------- presenter script: speaker notes of every slide as Word or a printable page ----------
  function toggleScript(e) {
    if (dlMenu) { dlMenu.remove(); dlMenu = null; return; }
    var items = [
      ['docx', t('scriptDocx'), t('scriptDocxHint'), function () { runScript('docx'); }],
      ['print', t('scriptPrint'), t('scriptPrintHint'), function () { runScript('print'); }],
      ['docx-blank', t('scriptBlankDocx'), t('scriptBlankHint'), function () { runScript('docx-blank'); }],
      ['print-blank', t('scriptBlankPrint'), t('scriptBlankHint'), function () { runScript('print-blank'); }]
    ];
    dlMenu = h('div', { class: 'dl-menu', dir: I.dir(), role: 'menu' });
    items.forEach(function (it) {
      var b = h('button', { type: 'button', role: 'menuitem', class: 'dl-item sc-' + it[0] }, '<b>' + it[1] + '</b><span>' + it[2] + '</span>');
      b.addEventListener('click', function () { dlMenu.remove(); dlMenu = null; it[3](); });
      dlMenu.appendChild(b);
    });
    document.body.appendChild(dlMenu);
    var r = e.currentTarget.getBoundingClientRect();
    dlMenu.style.top = (r.bottom + 8) + 'px';
    dlMenu.style.left = Math.max(8, Math.min(innerWidth - dlMenu.offsetWidth - 8, r.left + r.width / 2 - dlMenu.offsetWidth / 2)) + 'px';
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (dlMenu && !dlMenu.contains(ev.target)) { dlMenu.remove(); dlMenu = null; } document.removeEventListener('click', off); }); });
  }
  function runScript(kind) {
    var ov = h('div', { class: 'dl-overlay', dir: I.dir() }, '<div class="dl-box"><h3>' + t('dlWorking') + '</h3><p class="dl-step"></p><div class="dl-bar"><i></i></div><div class="dl-actions"></div></div>');
    document.body.appendChild(ov);
    var step = $('.dl-step', ov), bar = $('.dl-bar i', ov), act = $('.dl-actions', ov);
    function done(msg, detail) {
      $('h3', ov).textContent = msg; step.textContent = detail || ''; bar.style.width = '100%';
      var c = h('button', { type: 'button', class: 'dl-btn' }, t('close')); c.onclick = function () { ov.remove(); }; act.appendChild(c);
    }
    window.SlidesScript.build(kind, deck, base, ROOT, function (i, n) { step.textContent = t('dlSlide') + ' ' + (i + 1) + ' / ' + n; bar.style.width = Math.round(i / n * 90) + '%'; })
      .then(function (r) {
        if (/^print/.test(kind)) { if (r.printed) ov.remove(); else done(t('dlFailed'), t('popupBlocked')); }
        else done(t('dlDone'));
      }).catch(function (err) { done(t('dlFailed'), String(err && err.message || err)); });
  }
  function runDownload(kind) {
    var D = window.SlidesDownload, site = window.SLIDES_SITE || {};
    var ov = h('div', { class: 'dl-overlay', dir: I.dir() }, '<div class="dl-box"><h3>' + t('dlWorking') + '</h3><p class="dl-step"></p><div class="dl-bar"><i></i></div><div class="dl-actions"></div></div>');
    document.body.appendChild(ov);
    var step = $('.dl-step', ov), bar = $('.dl-bar i', ov), act = $('.dl-actions', ov);
    function closeBtn() { var c = h('button', { type: 'button', class: 'dl-btn' }, t('close')); c.onclick = function () { ov.remove(); }; act.appendChild(c); }
    function finish(msg, link) {
      $('h3', ov).textContent = msg; bar.style.width = '100%';
      if (link) act.appendChild(h('a', { class: 'dl-btn dl-primary', href: link[0], target: '_blank', rel: 'noopener' }, link[1]));
      closeBtn();
    }
    var token = (kind === 'gslides' && site.googleClientId) ? D.googleToken(site.googleClientId) : Promise.resolve(null);
    token.then(function (tok) {
      return D.capture(deck, base, ROOT, function (i, n) { step.textContent = t('dlSlide') + ' ' + (i + 1) + ' / ' + n; bar.style.width = Math.round(i / n * 90) + '%'; })
        .then(function (shots) {
          step.textContent = t('dlBuilding');
          if (kind === 'pdf') { D.save(D.makePdf(deck, shots), D.fileName(deck, 'pdf')); return finish(t('dlDone')); }
          return D.makePptx(deck, shots, ROOT).then(function (blob) {
            if (kind === 'pptx') { D.save(blob, D.fileName(deck, 'pptx')); return finish(t('dlDone')); }
            if (tok) {
              step.textContent = t('dlUploading');
              return D.uploadToGoogle(tok, deck, blob).then(function (f) { step.textContent = ''; finish(t('dlGoogleDone'), [f.webViewLink, t('dlOpenGoogle')]); });
            }
            D.save(blob, D.fileName(deck, 'pptx'));
            step.innerHTML = t('dlGoogleSteps');
            finish(t('dlDone'), ['https://docs.google.com/presentation/', t('dlOpenGoogle')]);
          });
        });
    }).catch(function (err) {
      $('h3', ov).textContent = t('dlFailed'); step.textContent = String(err && err.message || err); closeBtn();
    });
  }
  function fullscreen() {
    var el = document.documentElement;
    if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || function () {}).call(el);
    else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }
  function exportPdf() {
    var q = new URLSearchParams(location.search); q.delete('print-pdf'); q.delete('autoprint');
    var qs = q.toString();
    var url = location.pathname + '?' + (qs ? qs + '&' : '') + 'print-pdf&autoprint';
    if (OFFLINE) { location.href = url; return; }
    window.open(url, '_blank');
  }
  function copyLink() {
    var s = revealDeck.getCurrentSlide();
    var u = location.href.split('#')[0] + '#/' + (s.id || revealDeck.getIndices().h);
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast(t('copied')); }, function () { prompt(t('copyLink'), u); });
  }
  function toast(msg, ms) {
    var el = $('.player-toast') || document.body.appendChild(h('div', { class: 'player-toast', role: 'status' }));
    el.textContent = msg; el.classList.add('show'); clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, ms || 1800);
  }
  window.SlidesToast = toast;

  // ---------- contents panel with thumbnails ----------
  function toggleToc() {
    var p = $('.toc-panel');
    if (p) { p.classList.toggle('open'); if (p.classList.contains('open')) markCurrent(p); return; }
    p = h('aside', { class: 'toc-panel open', dir: I.dir(), 'aria-label': t('toc') });
    var head = h('div', { class: 'toc-head' }, '<strong>' + R.esc(R.plainTitle({ title: deck.title })) + '</strong>');
    head.appendChild(h('button', { type: 'button', class: 'toc-close', 'aria-label': t('close'), on: { click: toggleToc } }, '×'));
    p.appendChild(head);
    var list = h('ol', { class: 'toc-list' });
    deck.slides.forEach(function (s, i) {
      var li = h('li', { 'data-i': i, class: s.template === 'section' || s.template === 'cover' ? 'is-section' : '' });
      var thumb = h('div', { class: 'toc-thumb' });
      var canvas = h('div', { class: 'thumb-canvas sl', dir: deck.dir || 'rtl' });
      canvas.innerHTML = R.sectionHTML(s, { deck: deck, index: i, base: base, root: OFFLINE ? '' : ROOT }, { inert: true }).replace(/<aside class="notes">[\s\S]*?<\/aside>/, '');
      thumb.appendChild(canvas);
      li.appendChild(thumb);
      li.appendChild(h('span', { class: 'toc-label' }, '<b>' + (i + 1) + '</b> ' + R.esc(R.plainTitle(s) || '—')));
      li.addEventListener('click', function () { revealDeck.slide(i); if (innerWidth < 900) p.classList.remove('open'); });
      list.appendChild(li);
    });
    p.appendChild(list);
    document.body.appendChild(p);
    revealDeck.on('slidechanged', function () { markCurrent(p); });
    markCurrent(p);
  }
  function markCurrent(p) {
    var i = revealDeck.getIndices().h;
    p.querySelectorAll('.toc-list > li').forEach(function (li) { li.classList.toggle('current', +li.dataset.i === i); });
    var c = p.querySelector('.toc-list > li.current'); if (c) c.scrollIntoView({ block: 'nearest' });
  }

  // ---------- review flags ----------
  function countFlags() { return deck.slides.reduce(function (n, s) { return n + (s.flags ? s.flags.length : 0); }, 0); }
  function toggleReview() {
    var p = $('.review-panel');
    if (p) { p.remove(); return; }
    p = h('aside', { class: 'review-panel', dir: deck.dir || 'rtl' });
    var html = '<div class="toc-head"><strong>' + t('review') + '</strong><button type="button" class="toc-close">×</button></div><ol>';
    deck.slides.forEach(function (s, i) {
      (s.flags || []).forEach(function (f) {
        html += '<li data-i="' + i + '"><span class="flag-tag flag-' + R.esc(f.type || 'check') + '">' + R.esc(f.type || 'check') + '</span> <b>#' + (i + 1) + '</b> ' + R.md(f.text) + '</li>';
      });
    });
    p.innerHTML = html + '</ol>';
    p.querySelector('.toc-close').onclick = toggleReview;
    p.querySelectorAll('li').forEach(function (li) { li.onclick = function () { revealDeck.slide(+li.dataset.i); }; });
    document.body.appendChild(p);
  }

  // Keys pressed while a slide (iframe) has focus are forwarded here.
  // A slide may also ask to jump to another slide by id: parent.postMessage({ slidesGoto: 'slide-id' }, '*')
  window.addEventListener('message', function (e) {
    if (!e.data || !revealDeck) return;
    var fromSlide = [].some.call(document.querySelectorAll('.reveal .slide-frame'), function (f) { return f.contentWindow === e.source; });
    if (!fromSlide) return;
    if (e.data.slidesGoto) {
      var secs = [].slice.call(document.querySelectorAll('.reveal .slides > section'));
      var at = secs.findIndex(function (sec) { return sec.id === String(e.data.slidesGoto); });
      if (at >= 0) revealDeck.slide(at);
      return;
    }
    var k = e.data.slidesKey; if (!k) return;
    var R2 = revealDeck;
    var map = { ArrowLeft: R2.left, ArrowRight: R2.right, ArrowUp: R2.up, ArrowDown: R2.down, PageUp: R2.prev, PageDown: R2.next, ' ': R2.next,
      Escape: R2.toggleOverview, o: R2.toggleOverview, O: R2.toggleOverview, b: R2.togglePause, B: R2.togglePause, '.': R2.togglePause,
      f: fullscreen, F: fullscreen, t: toggleToc, T: toggleToc,
      s: function () { var n = R2.getPlugin('notes'); if (n) n.open(); }, S: function () { var n = R2.getPlugin('notes'); if (n) n.open(); } };
    if (map[k]) map[k].call(R2);
  });

  loadDeck().then(function (d) { deck = d; build(); }).catch(function (e) { fail(e.message); });
})();
