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

  g.SlidesDownload = { capture: capture, makePdf: makePdf, makePptx: makePptx, googleToken: googleToken, uploadToGoogle: uploadToGoogle, save: save, fileName: fileName };
})(window);
