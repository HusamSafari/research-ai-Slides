/* Slides — change log page: changes.html?deck=<slug>
   Reads decks/<slug>/history.json (written by `node tools/slides.mjs sync`) and lists, newest first,
   which slides were added, edited or removed and when. Filter by slide to see one slide's history. */
(function () {
  'use strict';
  var I = window.Slidesi18n, t = I.t, R = window.SlideRender;
  var slug = new URLSearchParams(location.search).get('deck') || '';
  var deck, hist, only = new URLSearchParams(location.search).get('slide') || '';
  var ACT = { added: 'logAdded', edited: 'logEdited', removed: 'logRemoved' };
  function when(iso) {
    try { return new Date(iso).toLocaleString(I.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'full', timeStyle: 'short' }); } catch (e) { return iso; }
  }
  function applyLang() {
    document.documentElement.lang = I.lang; document.documentElement.dir = I.dir();
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
  }
  function render() {
    applyLang();
    document.getElementById('deck-name').textContent = deck ? deck.title : slug;
    document.title = 'MBA Slides — ' + t('changes') + ' — ' + (deck ? deck.title : slug);
    var ids = deck ? deck.slides.map(function (s, i) { return [s.id, (i + 1) + '. ' + R.plainTitle(s)]; }) : [];
    var sel = document.getElementById('slide-filter');
    sel.innerHTML = '<option value="">' + t('allSlides') + '</option>' + ids.map(function (x) { return '<option value="' + R.esc(x[0]) + '"' + (x[0] === only ? ' selected' : '') + '>' + R.esc(x[1]) + '</option>'; }).join('');
    sel.onchange = function () { only = sel.value; history.replaceState(null, '', '?deck=' + encodeURIComponent(slug) + (only ? '&slide=' + encodeURIComponent(only) : '')); render(); };
    var entries = (hist && hist.entries) || [], total = 0, html = '';
    entries.forEach(function (e) {
      var ch = e.changes.filter(function (c) { return !only || c.slide === only; });
      if (!ch.length) return; total += ch.length;
      var counts = {}; ch.forEach(function (c) { counts[c.action] = (counts[c.action] || 0) + 1; });
      html += '<li class="ch-entry"><div class="ch-when"><time datetime="' + R.esc(e.date) + '">' + R.esc(when(e.date)) + '</time>' +
        Object.keys(counts).map(function (a) { return '<span class="ch-tag ch-' + a + '">' + t(ACT[a]) + ' ' + counts[a] + '</span>'; }).join('') + '</div>' +
        (e.note ? '<p class="ch-note">' + R.esc(e.note) + '</p>' : '') +
        '<ul class="ch-slides">' + ch.map(function (c) {
          var label = (c.n ? t('slideN') + ' ' + c.n + ' · ' : '') + R.esc(c.title);
          var link = c.action === 'removed' ? '<span>' + label + '</span>' : '<a href="decks/' + encodeURIComponent(slug) + '/#/' + encodeURIComponent(c.slide) + '">' + label + '</a>';
          return '<li class="ch-' + c.action + '"><i></i>' + link + ' <small>' + t(ACT[c.action]) + '</small></li>';
        }).join('') + '</ul></li>';
    });
    var last = entries[0];
    document.getElementById('summary').innerHTML = last
      ? '<span>' + t('lastChange') + ': <b>' + R.esc(when(last.date)) + '</b></span><span>' + total + ' ' + t('changeCount') + '</span>' +
        '<a class="btn" href="decks/' + encodeURIComponent(slug) + '/">' + t('open') + '</a><a class="btn ghost" href="editor.html?deck=' + encodeURIComponent(slug) + '">' + t('edit') + '</a>'
      : '';
    document.getElementById('list').innerHTML = html || '<p class="empty">' + t('logNone') + '</p>';
  }
  document.getElementById('lang-switch').onclick = function () { I.set(I.lang === 'ar' ? 'en' : 'ar'); render(); };
  Promise.all([
    fetch('decks/' + encodeURIComponent(slug) + '/deck.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    fetch('decks/' + encodeURIComponent(slug) + '/history.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (r) { deck = r[0]; hist = r[1]; render(); });
})();
