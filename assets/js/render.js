/*!
 * Slides — shared renderer.
 * Turns a slide object from deck.json into HTML. Used by the player, the editor
 * and the offline exporter, so a slide always looks the same everywhere.
 * No dependencies. Exposes window.SlideRender.
 */
(function (global) {
  'use strict';

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  // Tiny inline markup: **bold**, *em*, `code`, line breaks.
  function md(s) {
    if (s == null || s === '') return '';
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function asset(src, ctx) {
    if (!src) return '';
    if (/^(data:|https?:|blob:|\/)/.test(src)) return src;
    return (ctx && ctx.base ? ctx.base : '') + src;
  }
  function img(src, alt, cls, ctx) {
    if (!src) return '';
    return '<img class="' + (cls || '') + '" src="' + esc(asset(src, ctx)) + '" alt="' + esc(alt || '') + '" loading="lazy">';
  }
  function icon(name) {
    if (!name) return '';
    var I = ICONS[name];
    return I ? '<span class="ico" aria-hidden="true">' + I + '</span>' : '<span class="ico ico-text" aria-hidden="true">' + esc(name) + '</span>';
  }
  function head(s) {
    var h = '';
    if (s.kicker) h += '<div class="kicker">' + md(s.kicker) + '</div>';
    if (s.title) h += '<h2 class="title">' + md(s.title) + '</h2>';
    if (s.intro) h += '<p class="intro">' + md(s.intro) + '</p>';
    return h ? '<header class="s-head">' + h + '</header>' : '';
  }
  function foot(s) {
    var h = '';
    if (s.callout) h += '<div class="callout">' + md(s.callout) + '</div>';
    if (s.next) h += '<p class="next">' + md(s.next) + '</p>';
    return h ? '<footer class="s-foot">' + h + '</footer>' : '';
  }

  // Minimal line icons (stroke = currentColor)
  var P = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var ICONS = {
    bolt: P('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    check: P('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
    alert: P('<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>'),
    brain: P('<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>'),
    signal: P('<path d="M5 12a7 7 0 0 1 7-7M5 16a11 11 0 0 1 11-11"/><circle cx="6" cy="18" r="1.5"/>'),
    robot: P('<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6"/>'),
    chart: P('<path d="M4 19h16"/><path d="m5 15 4-4 4 3 6-7"/>'),
    file: P('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13l6 5M15 13l-6 5"/>'),
    boxes: P('<rect x="3" y="12" width="8" height="8"/><rect x="13" y="12" width="8" height="8"/><rect x="8" y="4" width="8" height="8"/>'),
    ship: P('<path d="M3 17l2 4h14l2-4z"/><path d="M5 17V10h14v7M9 10V6h6v4"/>'),
    calc: P('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h8"/>'),
    cloud: P('<path d="M7 18a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1-1 8z"/>'),
    server: P('<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>'),
    shield: P('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>'),
    link: P('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),
    clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    barcode: P('<path d="M4 5v14M7 5v14M10 5v14M14 5v14M16 5v14M20 5v14"/>'),
    globe: P('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    users: P('<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/>'),
    target: P('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    arrow: P('<path d="M19 12H5M11 6l-6 6 6 6"/>')
  };

  // ---------- templates ----------
  var T = {};

  T.cover = function (s, ctx) {
    var meta = arr(s.meta).map(function (m) { return '<li>' + md(m) + '</li>'; }).join('');
    return '<div class="cover">' +
      '<div class="cover-text">' +
        (s.eyebrow ? '<div class="cover-eyebrow">' + md(s.eyebrow) + '</div>' : '') +
        '<h1 class="cover-title">' + md(s.title) + '</h1>' +
        (s.subtitle ? '<p class="cover-sub">' + md(s.subtitle) + '</p>' : '') +
        (s.presenter ? '<p class="cover-presenter">' + md(s.presenter) + '</p>' : '') +
        (meta ? '<ul class="cover-meta">' + meta + '</ul>' : '') +
      '</div>' +
      '<div class="cover-art">' +
        '<div class="cover-chart" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        (s.image ? '<div class="cover-card">' + img(s.image, s.imageAlt, '', ctx) + '</div>' : '') +
      '</div>' +
      (s.logo ? img(s.logo, s.logoAlt, 'cover-logo', ctx) : '') +
    '</div>';
  };

  T.section = function (s, ctx) {
    return '<div class="section-slide">' + (s.image ? img(s.image, s.imageAlt, 'section-img', ctx) : '') +
      (s.number ? '<div class="section-num">' + md(s.number) + '</div>' : '') +
      '<h2 class="section-title">' + md(s.title) + '</h2>' +
      (s.subtitle ? '<p class="section-sub">' + md(s.subtitle) + '</p>' : '') +
    '</div>';
  };

  T.agenda = function (s) {
    var g = arr(s.groups).map(function (grp, gi) {
      var items = arr(grp.items).map(function (it) {
        var t = md(it.text || it);
        return it.to ? '<li><a href="#/' + esc(it.to) + '">' + t + '</a></li>' : '<li><span>' + t + '</span></li>';
      }).join('');
      var title = grp.to ? '<a href="#/' + esc(grp.to) + '">' + md(grp.title) + '</a>' : md(grp.title);
      return '<div class="ag-col tone-' + esc(grp.tone || ('g' + (gi + 1))) + '">' +
        '<div class="ag-head"><small>' + md(grp.label) + '</small><strong>' + title + '</strong></div>' +
        '<ul>' + items + '</ul></div>';
    }).join('');
    return head(s) + '<div class="agenda">' + g + '</div>' + (s.hint ? '<p class="hint">' + md(s.hint) + '</p>' : '') + foot(s);
  };

  T.cards = function (s, ctx) {
    var cols = s.columns || Math.min(arr(s.cards).length || 1, 4);
    var cards = arr(s.cards).map(function (c) {
      return '<article class="card' + (c.tone ? ' tone-' + esc(c.tone) : '') + '">' +
        (c.icon ? icon(c.icon) : '') +
        (c.label ? '<small class="card-label">' + md(c.label) + '</small>' : '') +
        (c.title ? '<h3>' + md(c.title) + '</h3>' : '') +
        (c.text ? '<p>' + md(c.text) + '</p>' : '') +
        (c.items ? '<ul>' + arr(c.items).map(function (i) { return '<li>' + md(i) + '</li>'; }).join('') + '</ul>' : '') +
      '</article>';
    }).join('');
    var feature = s.feature ? '<aside class="feature">' + (s.feature.icon ? icon(s.feature.icon) : '') +
      '<h3>' + md(s.feature.title) + '</h3><p>' + md(s.feature.text) + '</p>' +
      (s.feature.highlight ? '<p class="feature-hl">' + md(s.feature.highlight) + '</p>' : '') + '</aside>' : '';
    var layout = s.layout || 'grid';
    var body = '<div class="cards layout-' + esc(layout) + (s.compact ? ' compact' : '') + '" style="--cols:' + cols + '">' + cards + '</div>';
    if (s.image) body = '<div class="with-media">' + body + '<figure class="media">' + img(s.image, s.imageAlt, '', ctx) + '</figure></div>';
    if (feature) body = '<div class="with-feature">' + feature + body + '</div>';
    return head(s) + body + foot(s);
  };

  T.rows = function (s) {
    var rows = arr(s.rows).map(function (r, i) {
      return '<div class="row' + (i % 2 ? ' alt' : '') + '"><div class="row-label">' + md(r.label) + '</div><div class="row-text">' + md(r.text) + '</div></div>';
    }).join('');
    return head(s) + '<div class="rows">' + rows + '</div>' + foot(s);
  };

  T.columns = function (s) {
    var cols = arr(s.columns).map(function (c, i) {
      return '<div class="col' + (i === 1 ? ' accent' : '') + '">' +
        '<div class="col-title">' + md(c.title) + '</div>' +
        (c.subtitle ? '<div class="col-sub">' + md(c.subtitle) + '</div>' : '') +
        (c.body ? '<div class="col-body">' + md(c.body) + '</div>' : '') +
        (c.example ? '<div class="col-ex">' + md(c.example) + '</div>' : '') +
      '</div>';
    }).join('');
    return head(s) + '<div class="columns" style="--cols:' + (arr(s.columns).length || 1) + '">' + cols + '</div>' +
      (s.summary ? '<div class="summary">' + md(s.summary) + '</div>' : '') + foot(s);
  };

  T.procon = function (s) {
    function side(o, cls, ic) {
      o = o || {};
      return '<div class="pc ' + cls + '"><h3>' + icon(ic) + md(o.title) + '</h3><ul>' +
        arr(o.items).map(function (i) {
          return typeof i === 'string' ? '<li>' + md(i) + '</li>' : '<li><strong>' + md(i.term) + ':</strong> ' + md(i.text) + '</li>';
        }).join('') + '</ul></div>';
    }
    return head(s) + '<div class="procon">' + side(s.pros, 'pros', 'check') + side(s.cons, 'cons', 'alert') + '</div>' +
      (s.note ? '<div class="pc-note">' + md(s.note) + '</div>' : '') + foot(s);
  };

  T.table = function (s) {
    var hl = s.highlight == null ? -1 : +s.highlight;
    var th = arr(s.headers).map(function (h, i) { return '<th' + (i === hl ? ' class="hl"' : '') + '>' + md(h) + '</th>'; }).join('');
    var tb = arr(s.rows).map(function (r) {
      return '<tr>' + arr(r).map(function (c, i) {
        return (i === 0 ? '<th scope="row"' : '<td') + (i === hl ? ' class="hl"' : '') + '>' + md(c) + (i === 0 ? '</th>' : '</td>');
      }).join('') + '</tr>';
    }).join('');
    return head(s) + '<div class="table-wrap"><table class="data"><thead><tr>' + th + '</tr></thead><tbody>' + tb + '</tbody></table></div>' + foot(s);
  };

  T.stats = function (s) {
    var st = arr(s.stats).map(function (x, i) {
      return '<div class="stat s' + (i % 4) + '"><div class="stat-v">' + md(x.value) + '</div><div class="stat-l">' + md(x.label) + '</div></div>';
    }).join('');
    var cards = Array.isArray(s.cards) && s.cards.length ? '<div class="cards" style="--cols:' + s.cards.length + '">' + s.cards.map(function (c) {
      return '<article class="card"><h3>' + md(c.title) + '</h3><p>' + md(c.text) + '</p></article>'; }).join('') + '</div>' : '';
    var box = s.box ? '<div class="stat-box"><h3>' + md(s.box.title) + '</h3><p>' + md(s.box.text) + '</p></div>' : '';
    return head(s) + cards + '<div class="stats" style="--cols:' + (arr(s.stats).length || 1) + '">' + st + '</div>' + box + foot(s);
  };

  T.chart = function (s) {
    var max = +s.max || 0;
    arr(s.bars).forEach(function (b) { max = Math.max(max, +b.max || +b.value || 0); });
    var bars = arr(s.bars).map(function (b, i) {
      var pct = max ? Math.round((+b.value / (+b.max || max)) * 1000) / 10 : 0;
      return '<div class="bar b' + (i % 5) + '"><div class="bar-l">' + md(b.label) + '</div>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="bar-v">' + md(b.display || (b.value + (b.max ? '/' + b.max : ''))) + '</div></div>';
    }).join('');
    return head(s) + '<div class="chart" role="img" aria-label="' + esc(s.title || 'chart') + '">' + bars + '</div>' +
      (s.caption ? '<p class="caption">' + md(s.caption) + '</p>' : '') + foot(s);
  };

  T.timeline = function (s) {
    var it = arr(s.items).map(function (x) {
      return '<li><span class="tl-when">' + md(x.when) + '</span><span class="tl-text">' + md(x.text) + '</span></li>';
    }).join('');
    return head(s) + '<ol class="timeline">' + it + '</ol>' + foot(s);
  };

  T.flow = function (s) {
    var st = arr(s.steps).map(function (x, i) {
      return (i ? '<div class="flow-arrow" aria-hidden="true">' + ICONS.arrow + '</div>' : '') +
        '<div class="flow-step f' + (i % 4) + '"><small>' + md(x.label) + '</small><strong>' + md(x.title) + '</strong>' + (x.text ? '<span>' + md(x.text) + '</span>' : '') + '</div>';
    }).join('');
    return head(s) + '<div class="flow">' + st + '</div>' + foot(s);
  };

  T.split = function (s, ctx) {
    var items = arr(s.items).map(function (x) {
      return '<div class="item"><h3>' + md(x.title) + '</h3><p>' + md(x.text) + '</p></div>';
    }).join('');
    var aside = s.aside ? '<aside class="aside"><h3>' + md(s.aside.title) + '</h3><ul>' +
      arr(s.aside.items).map(function (i) { return '<li>' + md(i) + '</li>'; }).join('') + '</ul></aside>' : '';
    var media = s.image ? '<figure class="media">' + img(s.image, s.imageAlt, '', ctx) + '</figure>' : aside;
    return head(s) + '<div class="split' + (s.imageSide === 'start' ? ' media-start' : '') + '"><div class="items">' + items + '</div>' + media + '</div>' + foot(s);
  };

  T.bullets = function (s, ctx) {
    var it = arr(s.items).map(function (i) {
      return typeof i === 'string' ? '<li>' + md(i) + '</li>' : '<li><strong>' + md(i.term) + ':</strong> ' + md(i.text) + '</li>';
    }).join('');
    var list = (s.lead ? '<p class="lead">' + md(s.lead) + '</p>' : '') + '<ul class="bullets">' + it + '</ul>';
    var body = s.image ? '<div class="split' + (s.imageSide === 'start' ? ' media-start' : '') + '"><div class="items">' + list + '</div><figure class="media">' + img(s.image, s.imageAlt, '', ctx) + '</figure></div>' : list;
    return head(s) + body + foot(s);
  };

  T.image = function (s, ctx) {
    if (Array.isArray(s.images) && s.images.length) {
      return head(s) + '<div class="gallery" style="--n:' + s.images.length + '">' + s.images.map(function (g) {
        return '<figure>' + img(g.src, g.alt, '', ctx) + (g.caption ? '<figcaption>' + md(g.caption) + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>' + foot(s);
    }
    return head(s) + '<figure class="hero-img">' + img(s.image, s.imageAlt, '', ctx) +
      (s.caption ? '<figcaption>' + md(s.caption) + '</figcaption>' : '') + '</figure>' + foot(s);
  };

  T.references = function (s) {
    var it = arr(s.items).map(function (x) {
      return '<li><strong>' + md(x.label) + '</strong> ' + md(x.text) + '</li>';
    }).join('');
    return head(s) + '<ol class="refs" dir="ltr">' + it + '</ol>' + foot(s);
  };

  T.sources = function (s, ctx) {
    var it = arr(s.items).map(function (x) {
      return '<li>' + (x.thumb ? img(x.thumb, '', 'src-thumb', ctx) : '<span class="src-thumb"></span>') +
        '<div><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.url) + '</a><small>Source: ' + esc(x.source) + '</small></div></li>';
    }).join('');
    return head(s) + '<ul class="sources" dir="ltr">' + it + '</ul>' + foot(s);
  };

  T.thanks = function (s) {
    return '<div class="thanks"><h2>' + md(s.title) + '</h2>' + (s.subtitle ? '<p>' + md(s.subtitle) + '</p>' : '') + '</div>';
  };

  // ---------- template catalogue (used by the editor) ----------
  var F = {
    kicker: { k: 'kicker', label: 'Kicker / eyebrow', type: 'text' },
    title: { k: 'title', label: 'Title', type: 'text' },
    intro: { k: 'intro', label: 'Intro', type: 'textarea' },
    callout: { k: 'callout', label: 'Callout bar', type: 'textarea' },
    next: { k: 'next', label: 'Next-question footer', type: 'text' },
    image: { k: 'image', label: 'Image', type: 'image' },
    imageAlt: { k: 'imageAlt', label: 'Image alt text', type: 'text' }
  };
  var TEMPLATES = {
    cover: { label: 'Title / cover', fields: [
      { k: 'eyebrow', label: 'Eyebrow', type: 'text' }, F.title, { k: 'subtitle', label: 'Subtitle', type: 'text' },
      { k: 'presenter', label: 'Presenter', type: 'text' }, { k: 'meta', label: 'Meta lines', type: 'list' },
      F.image, F.imageAlt, { k: 'logo', label: 'Logo', type: 'image' }],
      sample: { template: 'cover', eyebrow: 'Course name', title: 'Presentation title', subtitle: 'Subtitle', presenter: 'Presenter name', meta: [] } },
    section: { label: 'Section divider', fields: [{ k: 'number', label: 'Number', type: 'text' }, F.title, { k: 'subtitle', label: 'Subtitle', type: 'text' }],
      sample: { template: 'section', number: '01', title: 'Section title', subtitle: '' } },
    agenda: { label: 'Agenda / map', fields: [F.kicker, F.title, { k: 'groups', label: 'Groups', type: 'group', sub: [
      { k: 'label', label: 'Label' }, { k: 'title', label: 'Title' }, { k: 'to', label: 'Link to slide id' }, { k: 'items', label: 'Items (text|slide-id per line)', type: 'links' }] }, { k: 'hint', label: 'Hint', type: 'text' }],
      sample: { template: 'agenda', title: 'Agenda', groups: [{ label: 'Part 1', title: 'Basics', items: [{ text: 'Topic A' }, { text: 'Topic B' }] }, { label: 'Part 2', title: 'Practice', items: [{ text: 'Topic C' }] }] } },
    bullets: { label: 'Bullets', fields: [F.kicker, F.title, { k: 'lead', label: 'Lead line', type: 'text' }, { k: 'items', label: 'Bullets (use "Term: text")', type: 'terms' }, F.image, F.imageAlt, F.callout, F.next],
      sample: { template: 'bullets', title: 'Key points', items: ['First point', 'Second point', 'Third point'] } },
    cards: { label: 'Cards', fields: [F.kicker, F.title, F.intro, { k: 'layout', label: 'Layout', type: 'select', options: ['grid', 'list'] }, { k: 'columns', label: 'Columns', type: 'number' },
      { k: 'cards', label: 'Cards', type: 'group', sub: [{ k: 'title', label: 'Title' }, { k: 'text', label: 'Text', type: 'textarea' }, { k: 'icon', label: 'Icon (' + Object.keys(ICONS).join(', ') + ')' }, { k: 'label', label: 'Small label' }] },
      F.image, F.imageAlt, F.callout, F.next],
      sample: { template: 'cards', title: 'Three ideas', cards: [{ title: 'Idea one', text: 'Short description', icon: 'bolt' }, { title: 'Idea two', text: 'Short description', icon: 'chart' }, { title: 'Idea three', text: 'Short description', icon: 'shield' }] } },
    rows: { label: 'Label rows', fields: [F.kicker, F.title, { k: 'rows', label: 'Rows', type: 'group', sub: [{ k: 'label', label: 'Label' }, { k: 'text', label: 'Text', type: 'textarea' }] }, F.callout, F.next],
      sample: { template: 'rows', title: 'Process', rows: [{ label: '1. Plan', text: 'What happens here' }, { label: '2. Build', text: 'What happens here' }, { label: '3. Run', text: 'What happens here' }] } },
    columns: { label: 'Comparison columns', fields: [F.kicker, F.title, { k: 'columns', label: 'Columns', type: 'group', sub: [{ k: 'title', label: 'Title' }, { k: 'subtitle', label: 'Subtitle' }, { k: 'body', label: 'Body', type: 'textarea' }, { k: 'example', label: 'Example', type: 'textarea' }] }, { k: 'summary', label: 'Summary bar', type: 'textarea' }, F.next],
      sample: { template: 'columns', title: 'A vs B vs C', columns: [{ title: 'A', subtitle: 'What it is', body: 'Description', example: 'Example' }, { title: 'B', subtitle: 'What it is', body: 'Description', example: 'Example' }, { title: 'C', subtitle: 'What it is', body: 'Description', example: 'Example' }], summary: 'One-line takeaway' } },
    procon: { label: 'Pros / cons', fields: [F.kicker, F.title, { k: 'pros', label: 'Pros', type: 'side' }, { k: 'cons', label: 'Cons', type: 'side' }, { k: 'note', label: 'Note', type: 'text' }, F.next],
      sample: { template: 'procon', title: 'Pros and cons', pros: { title: 'Pros', items: [{ term: 'Speed', text: 'faster delivery' }] }, cons: { title: 'Cons', items: [{ term: 'Cost', text: 'higher licence fees' }] } } },
    table: { label: 'Table', fields: [F.kicker, F.title, F.intro, { k: 'table', label: 'Table', type: 'table' }, { k: 'highlight', label: 'Highlight column #', type: 'number' }, F.callout, F.next],
      sample: { template: 'table', title: 'Comparison table', headers: ['Criterion', 'Option A', 'Option B'], rows: [['Cost', 'Low', 'High'], ['Speed', 'Fast', 'Slow']], highlight: 1 } },
    stats: { label: 'Big numbers', fields: [F.kicker, F.title, { k: 'stats', label: 'Stats', type: 'group', sub: [{ k: 'value', label: 'Value' }, { k: 'label', label: 'Label' }] }, { k: 'box', label: 'Info box', type: 'box' }, F.callout, F.next],
      sample: { template: 'stats', title: 'In numbers', stats: [{ value: '28M', label: 'Users' }, { value: '+170K', label: 'Customers' }, { value: '99.9%', label: 'Uptime' }] } },
    chart: { label: 'Bar chart', fields: [F.kicker, F.title, { k: 'bars', label: 'Bars', type: 'group', sub: [{ k: 'label', label: 'Label' }, { k: 'value', label: 'Value', type: 'number' }, { k: 'max', label: 'Max', type: 'number' }, { k: 'display', label: 'Shown value' }] }, { k: 'caption', label: 'Caption', type: 'text' }, F.next],
      sample: { template: 'chart', title: 'Scores', bars: [{ label: 'Cost', value: 4.7, max: 5 }, { label: 'Ease', value: 4.2, max: 5 }, { label: 'Speed', value: 3.8, max: 5 }] } },
    timeline: { label: 'Timeline', fields: [F.kicker, F.title, { k: 'items', label: 'Events', type: 'group', sub: [{ k: 'when', label: 'When' }, { k: 'text', label: 'What', type: 'textarea' }] }, F.callout, F.next],
      sample: { template: 'timeline', title: 'Timeline', items: [{ when: '2018', text: 'First event' }, { when: '2023', text: 'Second event' }, { when: '2026', text: 'Third event' }] } },
    flow: { label: 'Process diagram', fields: [F.kicker, F.title, { k: 'steps', label: 'Steps', type: 'group', sub: [{ k: 'label', label: 'Step label' }, { k: 'title', label: 'Title' }, { k: 'text', label: 'Text' }] }, F.callout, F.next],
      sample: { template: 'flow', title: 'How it flows', steps: [{ label: '1', title: 'Order', text: 'RFQ → PO' }, { label: '2', title: 'Ship', text: 'Track container' }, { label: '3', title: 'Receive', text: 'Barcode scan' }, { label: '4', title: 'Sell', text: 'Invoice' }], callout: 'Every movement creates an entry.' } },
    split: { label: 'List + image', fields: [F.kicker, F.title, { k: 'items', label: 'Items', type: 'group', sub: [{ k: 'title', label: 'Title' }, { k: 'text', label: 'Text', type: 'textarea' }] }, F.image, F.imageAlt, { k: 'imageSide', label: 'Image side', type: 'select', options: ['end', 'start'] }, F.callout, F.next],
      sample: { template: 'split', title: 'Topic with picture', items: [{ title: 'Point one', text: 'Detail' }, { title: 'Point two', text: 'Detail' }], image: '' } },
    image: { label: 'Full image', fields: [F.kicker, F.title, F.image, F.imageAlt, { k: 'caption', label: 'Caption', type: 'text' }, F.next],
      sample: { template: 'image', title: 'Image slide', image: '', caption: '' } },
    references: { label: 'References', fields: [F.kicker, F.title, { k: 'items', label: 'References', type: 'group', sub: [{ k: 'label', label: 'Label' }, { k: 'text', label: 'Citation', type: 'textarea' }] }],
      sample: { template: 'references', title: 'References', items: [{ label: '1.', text: 'Author (Year). *Title*. Publisher.' }] } },
    sources: { label: 'Image sources', fields: [F.title, { k: 'items', label: 'Sources', type: 'group', sub: [{ k: 'url', label: 'URL' }, { k: 'source', label: 'Site' }, { k: 'thumb', label: 'Thumbnail', type: 'image' }] }],
      sample: { template: 'sources', title: 'Image sources', items: [] } },
    thanks: { label: 'Closing', fields: [F.title, { k: 'subtitle', label: 'Subtitle', type: 'text' }],
      sample: { template: 'thanks', title: 'Thank you', subtitle: 'Questions?' } }
  };

  // ---------- public API ----------
  function slideHTML(s, ctx) {
    var fn = T[s.template] || T.bullets;
    var inner;
    try { inner = fn(s, ctx || {}); } catch (e) { inner = '<p class="render-error">Render error: ' + esc(e.message) + '</p>'; }
    var chrome = '';
    if (ctx && ctx.deck && ctx.deck.footer && s.footer !== false && ['cover', 'section', 'thanks'].indexOf(s.template) < 0) {
      chrome = '<div class="s-chrome"><span>' + md(ctx.deck.footer) + '</span><span class="s-num">' + (ctx.index + 1) + '</span></div>';
    }
    return '<div class="s-inner t-' + esc(s.template) + '">' + inner + '</div>' + chrome;
  }
  function sectionAttrs(s, ctx) {
    var tone = s.tone || 'blue';
    var a = ' id="' + esc(s.id || ('slide-' + ((ctx && ctx.index) || 0))) + '" class="tone-' + esc(tone) + '"';
    if (s.transition) a += ' data-transition="' + esc(s.transition) + '"';
    a += ' data-template="' + esc(s.template) + '"';
    return a;
  }
  function sectionHTML(s, ctx) {
    var notes = s.notes ? '<aside class="notes">' + md(s.notes) + '</aside>' : '';
    return '<section' + sectionAttrs(s, ctx) + '>' + slideHTML(s, ctx) + notes + '</section>';
  }
  function deckHTML(deck, base) {
    return arr(deck.slides).map(function (s, i) { return sectionHTML(s, { deck: deck, index: i, base: base }); }).join('\n');
  }
  function plainTitle(s) { return String((s && (s.title || s.eyebrow)) || '').replace(/\*\*|\*|`/g, '').replace(/\n/g, ' '); }

  global.SlideRender = {
    esc: esc, md: md, icons: ICONS, templates: TEMPLATES,
    slideHTML: slideHTML, sectionHTML: sectionHTML, deckHTML: deckHTML, plainTitle: plainTitle
  };
})(typeof window !== 'undefined' ? window : this);
