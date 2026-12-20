/* Slides — offline export.
   Builds ONE self-contained .html file: Reveal.js, fonts, the deck, every slide's
   HTML/CSS/JS and every image the slides point to are inlined, so the file opens
   from a USB stick with no network. Runs entirely in the browser. */
(function () {
  'use strict';
  var FONTS = ['plex-arabic-arabic-400.woff2', 'plex-arabic-arabic-700.woff2', 'plex-arabic-latin-400.woff2', 'plex-arabic-latin-700.woff2',
    'plex-arabic-arabic-600.woff2', 'plex-arabic-latin-600.woff2'];
  var ORNEV = 'https://ornev.com/static/core/fonts/ORNEVFont-Variable.ba8d9fd481db.woff2';

  function text(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.text(); }); }
  function dataURL(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); })
      .then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); }); });
  }
  function abs(u, base) { return new URL(u, new URL(base, location.href)).href; }
  function soft(p) { return p.then(function (x) { return x; }, function () { return null; }); }

  // Replace url(...) in a stylesheet with data URLs; drop @font-face rules whose file can't be fetched.
  function inlineCss(css, cssUrl) {
    var seen = {}, jobs = [];
    css.replace(/url\((['"]?)([^'")]+)\1\)/g, function (_, q, u) {
      if (/^data:/.test(u) || u in seen) return; seen[u] = null;
      jobs.push(soft(dataURL(abs(u, cssUrl))).then(function (d) { seen[u] = d; }));
    });
    return Promise.all(jobs).then(function () {
      css = css.replace(/@font-face\s*\{[^}]*\}/g, function (rule) { var m = rule.match(/url\((['"]?)([^'")]+)\1\)/); return m && !seen[m[2]] && !/^data:/.test(m[2]) ? '' : rule; });
      return css.replace(/url\((['"]?)([^'")]+)\1\)/g, function (m, q, u) { return seen[u] ? 'url(' + seen[u] + ')' : m; });
    });
  }

  // Inline images referenced from slide HTML/CSS/JS (src="img/x.png", url(img/x.png), etc.).
  var REF = /(\b(?:src|href|poster)\s*=\s*["'])([^"'#?][^"']*)(["'])|(url\(\s*["']?)([^"')]+)(["']?\s*\))|(["'])((?:\.\/)?img\/[^"']+)(["'])/gi;
  function isLocal(u) { return u && !/^(data:|https?:|blob:|mailto:|tel:|javascript:|#|\/\/)/i.test(u) && /\.(png|jpe?g|gif|webp|svg|avif|ico|woff2?|ttf|otf|mp4|webm|mp3|wav|json|csv)(\?|$)/i.test(u); }
  function inlineRefs(str, base, cache) {
    if (!str) return Promise.resolve(str);
    var urls = [];
    str.replace(REF, function (m, a, u1, c, d, u2, f, g, u3) { var u = u1 || u2 || u3; if (isLocal(u) && urls.indexOf(u) < 0) urls.push(u); });
    return Promise.all(urls.map(function (u) {
      var full = abs(u, base);
      if (!(full in cache)) cache[full] = soft(dataURL(full));
      return cache[full].then(function (d) { return [u, d]; });
    })).then(function (pairs) {
      var map = {}; pairs.forEach(function (p) { if (p[1]) map[p[0]] = p[1]; });
      return str.replace(REF, function (m, a, u1, c, d, u2, f, g, u3, h) {
        if (u1 && map[u1]) return a + map[u1] + c;
        if (u2 && map[u2]) return d + map[u2] + f;
        if (u3 && map[u3]) return g + map[u3] + h;
        return m;
      });
    });
  }
  function inlineDeck(deck, base) {
    var copy = JSON.parse(JSON.stringify(deck)), cache = {}, jobs = [];
    jobs.push(inlineRefs(copy.head, base, cache).then(function (v) { copy.head = v; }));
    (copy.slides || []).forEach(function (s) {
      ['html', 'css', 'js'].forEach(function (k) { jobs.push(inlineRefs(s[k], base, cache).then(function (v) { s[k] = v; })); });
    });
    return Promise.all(jobs).then(function () { return copy; });
  }
  function fonts(root) {
    var out = {};
    return Promise.all(FONTS.map(function (f) { return soft(dataURL(abs(root + 'assets/fonts/' + f, location.href))).then(function (d) { if (d) out[f] = d; }); })
      .concat([soft(dataURL(ORNEV)).then(function (d) { if (d) out.ornev = d; })])).then(function () { return out; });
  }
  function scriptSafe(s) { return s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'); }

  function build(deck, base, root) {
    root = root || './';
    var A = function (p) { return abs(root + p, location.href); };
    return Promise.all([
      text(A('assets/vendor/reveal/reset.css')),
      text(A('assets/vendor/reveal/reveal.css')),
      text(A('assets/css/slides.css')).then(function (c) { return inlineCss(c, A('assets/css/slides.css')); }),
      text(A('assets/css/player.css')),
      text(A('assets/vendor/reveal/reveal.js')),
      text(A('assets/vendor/reveal/plugin/notes.js')),
      text(A('assets/js/i18n.js')),
      text(A('assets/js/render.js')),
      text(A('assets/js/player.js')),
      inlineDeck(deck, base),
      fonts(root)
    ]).then(function (p) {
      var d = p[9];
      d.offline = { exported: new Date().toISOString() };
      var dir = d.dir || (d.lang === 'en' ? 'ltr' : 'rtl');
      return '<!DOCTYPE html>\n<html lang="' + (d.lang || 'ar') + '" dir="' + dir + '">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
        '<title>' + window.SlideRender.esc(window.SlideRender.plainTitle({ title: d.title })) + '</title>\n' +
        '<style>' + p[0] + '\n' + p[1] + '\n' + p[2] + '\n' + p[3] + '</style>\n</head>\n<body class="player">\n' +
        '<div class="reveal"><div class="slides"></div></div>\n' +
        '<script>window.__SLIDES_OFFLINE__ = ' + scriptSafe(JSON.stringify({ deck: d })) + ';window.__SLIDES_FONTS__ = ' + scriptSafe(JSON.stringify(p[10])) + ';<\/script>\n' +
        [p[4], p[5], p[6], p[7], p[8]].map(function (js) { return '<script>' + scriptSafe(js) + '<\/script>'; }).join('\n') +
        '\n</body>\n</html>\n';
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
      return build(deck, base, root).then(function (html) { save((deck.slug || 'presentation') + '-offline.html', html); return html.length; })
        .catch(function (e) { alert('Export failed: ' + e.message); throw e; });
    }
  };
})();
