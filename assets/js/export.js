/* Slides — offline export.
   Builds ONE self-contained .html file: Reveal.js, the theme, fonts, the deck and
   every image are inlined, so the file opens from a USB stick with no network.
   Runs entirely in the browser; nothing is uploaded anywhere. */
(function () {
  'use strict';
  var IMAGE_KEYS = { image: 1, logo: 1, thumb: 1, src: 1, thumbnail: 1 };

  function text(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); }); }
  function dataURL(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); })
      .then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); }); });
  }
  function abs(u, base) { return new URL(u, new URL(base, location.href)).href; }

  // Inline url(...) references inside a stylesheet (fonts).
  function inlineCss(css, cssUrl) {
    var jobs = [], seen = {};
    css.replace(/url\((['"]?)([^'")]+)\1\)/g, function (_, q, u) {
      if (/^data:/.test(u) || seen[u]) return; seen[u] = 1;
      jobs.push(dataURL(abs(u, cssUrl)).then(function (d) { seen[u] = d; }, function () { seen[u] = null; }));
    });
    return Promise.all(jobs).then(function () {
      // a font that could not be fetched is dropped, so the offline file never calls the network
      css = css.replace(/@font-face\s*\{[^}]*\}/g, function (rule) {
        var m = rule.match(/url\((['"]?)([^'")]+)\1\)/); return m && seen[m[2]] === null ? '' : rule;
      });
      return css.replace(/url\((['"]?)([^'")]+)\1\)/g, function (m, q, u) { return /^data:/.test(u) ? m : 'url(' + seen[u] + ')'; });
    });
  }
  // Deep-copy the deck replacing image paths with data URLs.
  function inlineImages(deck, base) {
    var copy = JSON.parse(JSON.stringify(deck)), jobs = [];
    (function walk(o) {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === 'string' && IMAGE_KEYS[k] && v && !/^data:/.test(v)) {
          jobs.push(dataURL(/^(https?:|\/)/.test(v) ? v : base + v).then(function (d) { o[k] = d; }, function () { /* keep link */ }));
        } else if (typeof v === 'object') walk(v);
      });
    })(copy);
    return Promise.all(jobs).then(function () { return copy; });
  }
  function scriptSafe(s) { return s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'); }

  function build(deck, base, root) {
    root = root || './';
    var A = function (p) { return abs(root + p, location.href); };
    return Promise.all([
      text(A('assets/vendor/reveal/reset.css')),
      text(A('assets/vendor/reveal/reveal.css')),
      text(A('assets/css/slides.css')).then(function (c) { return inlineCss(c, A('assets/css/slides.css')); }),
      text(A('assets/css/themes.css')),
      text(A('assets/css/player.css')),
      text(A('assets/vendor/reveal/reveal.js')),
      text(A('assets/vendor/reveal/plugin/notes.js')),
      text(A('assets/js/i18n.js')),
      text(A('assets/js/render.js')),
      text(A('assets/js/player.js')),
      inlineImages(deck, base)
    ]).then(function (p) {
      var d = p[10];
      d.offline = { exported: new Date().toISOString() };
      var dir = d.dir || (d.lang === 'ar' ? 'rtl' : 'ltr');
      return '<!DOCTYPE html>\n<html lang="' + (d.lang || 'ar') + '" dir="' + dir + '">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
        '<title>' + window.SlideRender.esc(window.SlideRender.plainTitle({ title: d.title })) + '</title>\n' +
        '<style>' + p[0] + '\n' + p[1] + '\n' + p[2] + '\n' + p[3] + '\n' + p[4] + '</style>\n</head>\n<body class="player">\n' +
        '<div class="reveal"><div class="slides"></div></div>\n' +
        '<script>window.__SLIDES_OFFLINE__ = ' + scriptSafe(JSON.stringify({ deck: d })) + ';<\/script>\n' +
        ['<script>' + scriptSafe(p[5]) + '<\/script>', '<script>' + scriptSafe(p[6]) + '<\/script>',
         '<script>' + scriptSafe(p[7]) + '<\/script>', '<script>' + scriptSafe(p[8]) + '<\/script>',
         '<script>' + scriptSafe(p[9]) + '<\/script>'].join('\n') + '\n</body>\n</html>\n';
    });
  }

  function save(name, content, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: type || 'text/html' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  window.SlidesExport = {
    build: build, save: save,
    offline: function (deck, base, root) {
      if (window.SlidesToast) window.SlidesToast(window.Slidesi18n.t('building'), 4000);
      return build(deck, base, root).then(function (html) {
        save((deck.slug || 'presentation') + '-offline.html', html);
        return html.length;
      }).catch(function (e) { alert('Export failed: ' + e.message); throw e; });
    }
  };
})();
