/* Slides — download a deck as PDF, PowerPoint (.pptx) or Google Slides.
   Each slide runs in a sandboxed frame, so the player cannot read it directly. Instead every
   slide is loaded once more in a hidden frame that draws itself as a JPEG
   (assets/vendor/modern-screenshot.js) and posts the image back.
   - PDF: a small built-in writer, one 16:9 page per slide.
   - PowerPoint: PptxGenJS (assets/vendor/pptxgen.bundle.js), one picture per slide, speaker notes kept.
   - Google Slides: when SLIDES_SITE.googleClientId is set, the .pptx is uploaded to the user's
     Google Drive and converted to Google Slides (scope drive.file, the user signs in with Google).
     Otherwise the .pptx is downloaded and the user opens it in Google Slides.
   Slides become pictures: text is not editable in the PowerPoint/Google copy. */
(function (g) {
  'use strict';
  var R = g.SlideRender;
  var GSI = 'https://accounts.google.com/gsi/client';
  var PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

  function loadScript(src) {
    return new Promise(function (ok, no) {
      if (document.querySelector('script[data-src="' + src + '"]')) return ok();
      var s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = ok;
      s.onerror = function () { no(new Error('load ' + src)); }; document.head.appendChild(s);
    });
  }
  function fileName(deck, ext) {
    return String(deck.slug || deck.title || 'slides').replace(/[\\/:*?"<>|]+/g, '-') + '.' + ext;
  }
  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function plain(md) {
    return String(md || '').replace(/[*_`#>]+/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
  }
  function visible(deck) {
    return (deck.slides || []).filter(function (s) { return !(s.flags && s.flags.hidden); });
  }

  // ---------- capture every slide as an image ----------
  function capture(deck, base, root, onProgress, opts) {
    opts = opts || {};
    var slides = visible(deck), out = [], lib = new URL(root + 'assets/vendor/modern-screenshot.js', location.href).href;
    var holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;top:0;left:0;width:1280px;height:720px;overflow:hidden;z-index:1;pointer-events:none';
    document.body.appendChild(holder);
    function one(i) {
      if (i >= slides.length) return Promise.resolve(out);
      onProgress && onProgress(i, slides.length);
      return new Promise(function (ok, no) {
        var id = 'cap' + i + '_' + Date.now(), fr = document.createElement('iframe'), timer;
        fr.setAttribute('sandbox', 'allow-scripts');
        fr.style.cssText = 'width:1280px;height:720px;border:0;background:#fff';
        function onMsg(e) {
          var d = e.data; if (!d || d.slidesShot !== id) return;
          clearTimeout(timer); removeEventListener('message', onMsg); fr.remove();
          if (d.error) no(new Error(d.error)); else ok(d.url);
        }
        addEventListener('message', onMsg);
        fr.onload = function () { fr.contentWindow.postMessage({ slidesCapture: { id: id, lib: lib, scale: opts.scale || 1.5, quality: 0.9 } }, '*'); };
        timer = setTimeout(function () { removeEventListener('message', onMsg); fr.remove(); no(new Error('timeout')); }, 30000);
        fr.srcdoc = R.slideDoc(slides[i], { deck: deck, base: base, root: root });
        holder.appendChild(fr);
      }).then(function (url) {
        out.push({ url: url, notes: plain(slides[i].notes), title: R.plainTitle ? R.plainTitle(slides[i]) : (slides[i].title || '') });
        return one(i + 1);
      });
    }
    return one(0).then(function (r) { holder.remove(); return r; }, function (e) { holder.remove(); throw e; });
  }

  // ---------- PDF (JPEG pages) ----------
  function bytesOf(dataUrl) {
    var b = atob(dataUrl.split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }
  function jpegSize(u) {
    for (var i = 2; i < u.length;) {
      if (u[i] !== 0xFF) { i++; continue; }
      var m = u[i + 1], len = (u[i + 2] << 8) | u[i + 3];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: (u[i + 5] << 8) | u[i + 6], w: (u[i + 7] << 8) | u[i + 8] };
      i += 2 + len;
    }
    return { w: 1920, h: 1080 };
  }
  function makePdf(deck, shots) {
    var enc = new TextEncoder(), parts = [], offs = [], pos = 0, W = 960, H = 540;
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); pos += b.length; }
    function obj(n, body) { offs[n] = pos; put(n + ' 0 obj\n'); body(); put('\nendobj\n'); }
    var n = shots.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, function () { put('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { put('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>'); });
    shots.forEach(function (s, i) {
      var p = 3 + i * 3, img = bytesOf(s.url), sz = jpegSize(img), cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      obj(p, function () { put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>'); });
      obj(p + 1, function () { put('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'); });
      obj(p + 2, function () { put('<< /Type /XObject /Subtype /Image /Width ' + sz.w + ' /Height ' + sz.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.length + ' >>\nstream\n'); put(img); put('\nendstream'); });
    });
    var total = 3 + n * 3, xref = pos, x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var k = 1; k < total; k++) x += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }

  // ---------- PowerPoint ----------
  function makePptx(deck, shots, root) {
    return loadScript(root + 'assets/vendor/pptxgen.bundle.js').then(function () {
      var pres = new g.PptxGenJS();
      pres.layout = 'LAYOUT_WIDE'; pres.title = deck.title || ''; pres.subject = deck.subject || '';
      if ((deck.dir || (deck.lang === 'ar' ? 'rtl' : 'ltr')) === 'rtl') pres.rtlMode = true;
      shots.forEach(function (s) {
        var sl = pres.addSlide();
        sl.addImage({ data: s.url, x: 0, y: 0, w: 13.333, h: 7.5, altText: s.title });
        if (s.notes) sl.addNotes(s.notes);
      });
      return pres.write({ outputType: 'blob' });
    }).then(function (b) { return b.type ? b : new Blob([b], { type: PPTX_TYPE }); });
  }

  // ---------- Google Slides ----------
  function googleToken(clientId) {
    return loadScript(GSI).then(function () {
      return new Promise(function (ok, no) {
        var c = g.google.accounts.oauth2.initTokenClient({
          client_id: clientId, scope: 'https://www.googleapis.com/auth/drive.file',
          callback: function (r) { if (r && r.access_token) ok(r.access_token); else no(new Error((r && r.error) || 'auth')); },
          error_callback: function (e) { no(new Error((e && e.type) || 'auth')); }
        });
        c.requestAccessToken();
      });
    });
  }
  function uploadToGoogle(token, deck, pptx) {
    var b = 'slides' + Date.now(), meta = { name: deck.title || deck.slug || 'Slides', mimeType: 'application/vnd.google-apps.presentation' };
    var body = new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: ' + PPTX_TYPE + '\r\n\r\n', pptx, '\r\n--' + b + '--'],
      { type: 'multipart/related; boundary=' + b });
    return fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: body
    }).then(function (r) { if (!r.ok) throw new Error('drive ' + r.status); return r.json(); });
  }


  // ---------- ready-made menu + progress (used by the editor; the player has its own toolbar copy) ----------
  var STYLE = '.sd-menu{position:fixed;z-index:2147483000;width:300px;background:#FFFEFB;border:1px solid #DDD7CF;border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:6px;display:flex;flex-direction:column;gap:2px}' +
    '.sd-item{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:1px;padding:9px 12px;border-radius:8px;font-size:14px;color:#2A2622}.sd-item b{font-weight:600}.sd-item span{font-size:12px;color:#857E77}.sd-item:hover,.sd-item:focus-visible{background:#ECE7E0}' +
    '.sd-ov{position:fixed;inset:0;z-index:2147483001;background:rgba(36,33,30,.96);display:grid;place-items:center}.sd-box{width:min(440px,90vw);background:#FFFEFB;border-radius:12px;padding:22px 24px;display:flex;flex-direction:column;gap:12px;color:#2A2622}' +
    '.sd-box h3{margin:0;font-size:18px}.sd-step{margin:0;font-size:14px;color:#5A544E;line-height:1.6;min-height:22px}.sd-bar{height:6px;background:#ECE7E0;border-radius:3px;overflow:hidden}.sd-bar i{display:block;height:100%;width:0;background:#35596A;transition:width .3s}' +
    '.sd-actions{display:flex;gap:8px;justify-content:flex-end}.sd-btn{all:unset;cursor:pointer;padding:7px 16px;border-radius:8px;background:#ECE7E0;font-size:14px}.sd-btn.sd-primary{background:#F0CC71;font-weight:600}';
  function css() { if (document.getElementById('sd-style')) return; var st = document.createElement('style'); st.id = 'sd-style'; st.textContent = STYLE; document.head.appendChild(st); }
  function T(k) { var I = g.Slidesi18n; return I ? I.t(k) : k; }
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  function run(kind, o) {
    css();
    var site = g.SLIDES_SITE || {}, dir = g.Slidesi18n ? g.Slidesi18n.dir() : 'rtl';
    var ov = document.createElement('div'); ov.className = 'sd-ov'; ov.dir = dir;
    ov.innerHTML = '<div class="sd-box"><h3>' + T('dlWorking') + '</h3><p class="sd-step"></p><div class="sd-bar"><i></i></div><div class="sd-actions"></div></div>';
    document.body.appendChild(ov);
    var h3 = ov.querySelector('h3'), step = ov.querySelector('.sd-step'), bar = ov.querySelector('.sd-bar i'), act = ov.querySelector('.sd-actions');
    function btn(label, href, primary) {
      var b = document.createElement(href ? 'a' : 'button'); b.className = 'sd-btn' + (primary ? ' sd-primary' : ''); b.textContent = label;
      if (href) { b.href = href; b.target = '_blank'; b.rel = 'noopener'; } else b.onclick = function () { ov.remove(); };
      act.appendChild(b);
    }
    function finish(msg, link) { h3.textContent = msg; bar.style.width = '100%'; if (link) btn(link[1], link[0], true); btn(T('close')); }
    var token = (kind === 'gslides' && site.googleClientId) ? googleToken(site.googleClientId) : Promise.resolve(null);
    token.then(function (tok) {
      return capture(o.deck, o.base, o.root, function (i, n) { step.textContent = T('dlSlide') + ' ' + (i + 1) + ' / ' + n; bar.style.width = Math.round(i / n * 90) + '%'; })
        .then(function (shots) {
          step.textContent = T('dlBuilding');
          if (kind === 'pdf') { save(makePdf(o.deck, shots), fileName(o.deck, 'pdf')); return finish(T('dlDone')); }
          return makePptx(o.deck, shots, o.root).then(function (blob) {
            if (kind === 'pptx') { save(blob, fileName(o.deck, 'pptx')); return finish(T('dlDone')); }
            if (tok) { step.textContent = T('dlUploading'); return uploadToGoogle(tok, o.deck, blob).then(function (f) { step.textContent = ''; finish(T('dlGoogleDone'), [f.webViewLink, T('dlOpenGoogle')]); }); }
            save(blob, fileName(o.deck, 'pptx')); step.textContent = T('dlGoogleSteps');
            finish(T('dlDone'), ['https://docs.google.com/presentation/', T('dlOpenGoogle')]);
          });
        });
    }).catch(function (err) { h3.textContent = T('dlFailed'); step.textContent = String(err && err.message || err); btn(T('close')); });
  }
  // o: { deck, base, root, print(), offline() } — deck may be a function returning the current deck
  function menu(anchor, o) {
    css();
    if (openMenu) return closeMenu();
    var site = g.SLIDES_SITE || {};
    function opts() { return { deck: typeof o.deck === 'function' ? o.deck() : o.deck, base: typeof o.base === 'function' ? o.base() : o.base, root: o.root || '' }; }
    var items = [
      ['pdf', T('dlPdf'), T('dlPdfHint'), function () { run('pdf', opts()); }],
      ['pptx', T('dlPptx'), T('dlPptxHint'), function () { run('pptx', opts()); }],
      ['gslides', T('dlGoogle'), site.googleClientId ? T('dlGoogleHint') : T('dlGoogleHintFile'), function () { run('gslides', opts()); }]
    ];
    if (o.print) items.push(['print', T('dlPrint'), T('dlPrintHint'), o.print]);
    if (o.offline) items.push(['html', T('offline'), T('dlHtmlHint'), o.offline]);
    var m = document.createElement('div'); m.className = 'sd-menu'; m.setAttribute('role', 'menu'); m.dir = g.Slidesi18n ? g.Slidesi18n.dir() : 'rtl';
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sd-item'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<b>' + it[1] + '</b><span>' + it[2] + '</span>';
      b.onclick = function () { closeMenu(); it[3](); };
      m.appendChild(b);
    });
    document.body.appendChild(m); openMenu = m;
    var r = anchor.getBoundingClientRect();
    m.style.top = (r.bottom + 6) + 'px';
    m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left + r.width / 2 - m.offsetWidth / 2)) + 'px';
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (openMenu && !openMenu.contains(ev.target) && ev.target !== anchor) closeMenu(); document.removeEventListener('click', off); }); });
  }

  g.SlidesDownload = { capture: capture, makePdf: makePdf, makePptx: makePptx, googleToken: googleToken, uploadToGoogle: uploadToGoogle, save: save, fileName: fileName, menu: menu, run: run };
})(window);
