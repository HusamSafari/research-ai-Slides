/*!
 * Slides — shared renderer.
 * Every slide is an HTML slide: you write HTML, CSS and JavaScript and it runs
 * inside the slide, on a 1280×720 canvas. Each slide runs in a sandboxed iframe,
 * so scripts (calculators, charts, small apps) work but cannot touch the site,
 * other slides or the editor's saved drafts.
 *
 * deck.head  — HTML/CSS/JS shared by every slide in the deck (the deck's "template")
 * slide.html — the slide's own markup (a full <!DOCTYPE html> document also works)
 * slide.css  — extra CSS for this slide
 * slide.js   — JavaScript for this slide (runs after the markup is in the page)
 *
 * Used by the player, the editor and the offline exporter. Exposes window.SlideRender.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function md(s) {
    if (s == null || s === '') return '';
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
  }
  function closeScript(s) { return String(s || '').replace(/<\/script/gi, '<\\/script'); }

  // Base layer every slide gets: canvas size, font, direction, and key forwarding
  // so ← → Space Esc F S keep driving the presentation while a slide has focus.
  var BASE_CSS =
    "@font-face{font-family:'ORNEV Font';src:url(https://ornev.com/static/core/fonts/ORNEVFont-Variable.ba8d9fd481db.woff2) format('woff2');font-weight:300 800;font-display:swap}" +
    "@font-face{font-family:'Plex Arabic';font-weight:400;src:url(%FONT%plex-arabic-arabic-400.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF}" +
    "@font-face{font-family:'Plex Arabic';font-weight:700;src:url(%FONT%plex-arabic-arabic-700.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF}" +
    "@font-face{font-family:'Plex Arabic';font-weight:400;src:url(%FONT%plex-arabic-latin-400.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC}" +
    "@font-face{font-family:'Plex Arabic';font-weight:700;src:url(%FONT%plex-arabic-latin-700.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC}" +
    ":root{--font:'ORNEV Font','Plex Arabic','SF Pro Text','SF Arabic',-apple-system,system-ui,'Segoe UI',sans-serif;" +
    "--ink:#2A2622;--ink-2:#5A544E;--muted:#857E77;--bg:#F4F1EC;--bg-2:#ECE7E0;--card:#FFFEFB;--line:#DDD7CF;" +
    "--slate:#35596A;--brass:#B8925A;--olive:#6B7A55;--night:#24211E;--gold:#F0CC71;--brand:#E20202}" +
    "*{box-sizing:border-box}html,body{margin:0;width:1280px;height:720px;overflow:hidden}" +
    "body{font-family:var(--font);color:var(--ink);background:var(--bg);line-height:1.5;font-size:22px}";
  var KEY_JS =
    "(function(){var K={ArrowLeft:1,ArrowRight:1,ArrowUp:1,ArrowDown:1,PageUp:1,PageDown:1,' ':1,Escape:1,f:1,F:1,s:1,S:1,t:1,T:1,o:1,O:1,b:1,B:1,'.':1};" +
    "addEventListener('keydown',function(e){var t=e.target;if(t&&(t.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(t.tagName)))return;" +
    "if(K[e.key]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();parent.postMessage({slidesKey:e.key},'*')}});" +
    // slide state from the player: html.is-active while the slide is on screen (CSS animations key off it),
    // and 'slide:enter' / 'slide:leave' events for slide scripts.
    "addEventListener('message',function(e){var d=e.data;if(!d||!d.slidesState)return;var h=document.documentElement,c=h.classList;" +
    "if(d.slidesState==='enter'){c.remove('is-active');void h.offsetWidth;c.add('is-active');document.dispatchEvent(new Event('slide:enter'))}" +
    "else{c.remove('is-active');document.dispatchEvent(new Event('slide:leave'))}});" +
    // export: the player asks a hidden copy of the slide to draw itself as an image (PDF / PowerPoint / Google Slides).
    "addEventListener('message',function(e){var d=e.data&&e.data.slidesCapture;if(!d)return;" +
    "function done(m){parent.postMessage(Object.assign({slidesShot:d.id},m),'*')}" +
    "function go(){var fr=document.fonts?document.fonts.ready:Promise.resolve();fr.then(function(){return new Promise(function(r){setTimeout(r,d.wait||700)})})" +
    ".then(function(){document.documentElement.classList.remove('is-active');return modernScreenshot.domToJpeg(document.documentElement,{width:1280,height:720,scale:d.scale||1.5,quality:d.quality||0.9,backgroundColor:'#ffffff'})})" +
    ".then(function(u){done({url:u})},function(err){done({error:String(err&&err.message||err)})})}" +
    "if(window.modernScreenshot)go();else{var sc=document.createElement('script');sc.src=d.lib;sc.onload=go;sc.onerror=function(){done({error:'lib'})};document.head.appendChild(sc)}})})();";


  // Editor only: click any text in the preview to change it in place. Runs right after the slide's HTML and
  // before its JavaScript, so text written in the HTML gets its position (__si); text added later by the
  // slide's script has none and is looked up in the JavaScript instead (see editor.js).
  var EDIT_JS =
    "(function(){var SKIP={SCRIPT:1,STYLE:1,TEMPLATE:1,NOSCRIPT:1,TEXTAREA:1};" +
    "function walk(root,cb){var w=document.createTreeWalker(root,4,{acceptNode:function(n){if(!/\\S/.test(n.data))return 2;for(var p=n.parentNode;p&&p!==root;p=p.parentNode)if(SKIP[p.nodeName])return 2;return 1}});var n,i=0;while((n=w.nextNode()))cb(n,i++)}" +
    "if(!window.__ED_NOTAG)walk(document.body,function(n,i){n.__si=i});" +
    "var st=document.createElement('style');st.textContent='html.ed-on .__ed-hl{outline:2px dashed #1a73e8!important;outline-offset:2px;cursor:text!important}#__ed{position:fixed;z-index:2147483647;margin:0;background:#fffbe6;color:#202124;border:2px solid #1a73e8;border-radius:6px;padding:2px 6px;resize:none;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.25);outline:none}';" +
    "document.head.appendChild(st);var H=document.documentElement,on=true,hl=null,ta=null;H.classList.add('ed-on');" +
    "addEventListener('message',function(e){if(e.data&&'slidesEditMode' in e.data){on=!!e.data.slidesEditMode;H.classList.toggle('ed-on',on);if(!on&&hl){hl.classList.remove('__ed-hl');hl=null}}});" +
    "function textAt(x,y){var n=null;if(document.caretRangeFromPoint){var r=document.caretRangeFromPoint(x,y);n=r&&r.startContainer}else if(document.caretPositionFromPoint){var p=document.caretPositionFromPoint(x,y);n=p&&p.offsetNode}" +
    "if(!n||n.nodeType!==3||!/\\S/.test(n.data))return null;var rg=document.createRange();rg.selectNodeContents(n);var b=rg.getBoundingClientRect();if(x<b.left-4||x>b.right+4||y<b.top-4||y>b.bottom+4)return null;return n}" +
    "addEventListener('mousemove',function(e){if(!on||ta||e.target.id==='__mv'||e.target.id==='__rz')return;var n=textAt(e.clientX,e.clientY),el=n&&n.parentElement;if(el===hl)return;if(hl)hl.classList.remove('__ed-hl');hl=el;if(el)el.classList.add('__ed-hl')},true);" +
    "function open(n){var rg=document.createRange();rg.selectNodeContents(n);var b=rg.getBoundingClientRect(),cs=getComputedStyle(n.parentElement),old=n.data.trim();" +
    "ta=document.createElement('textarea');ta.id='__ed';ta.value=old;ta.dir=cs.direction;" +
    "ta.style.cssText+=';left:'+Math.max(2,b.left-8)+'px;top:'+Math.max(2,b.top-4)+'px;width:'+Math.min(innerWidth-8,Math.max(180,b.width+40))+'px;font:'+cs.fontWeight+' '+cs.fontSize+'/'+cs.lineHeight+' '+cs.fontFamily;" +
    "document.body.appendChild(ta);function fit(){ta.style.height='auto';ta.style.height=ta.scrollHeight+4+'px'}fit();ta.focus();ta.select();ta.oninput=fit;" +
    "var done=false;function close(save){if(done)return;done=true;var v=ta.value.replace(/\\s+$/,'');ta.remove();ta=null;if(!save||v===old)return;" +
    "var lead=n.data.match(/^\\s*/)[0],trail=n.data.match(/\\s*$/)[0];n.data=lead+v+trail;parent.postMessage({slidesTextEdit:{i:n.__si==null?null:n.__si,old:old,text:v}},'*')}" +
    "ta.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();close(true)}else if(e.key==='Escape'){e.preventDefault();close(false)}};ta.onblur=function(){close(true)}}" +
    "function grab(e){if(window.__edSkip&&e.type==='click'){window.__edSkip=0;e.stopPropagation();return}if(!on||(e.target&&(e.target.id==='__ed'||e.target.id==='__mv'||e.target.id==='__rz')))return;if(ta&&e.type==='mousedown')ta.blur();var n=textAt(e.clientX,e.clientY);if(!n){if(e.type==='click'&&window.__edSelect)window.__edSelect(null);return}e.preventDefault();e.stopPropagation();if(e.type==='click'&&!ta){if(hl){hl.classList.remove('__ed-hl');hl=null}open(n);if(window.__edSelect)window.__edSelect(n.parentElement)}}" +
    "addEventListener('click',grab,true);addEventListener('mousedown',grab,true)})();" +
    '(' + fmtMain.toString() + ')();';


  // Editor only (runs inside the slide iframe): select an element, then change its look from the format bar
  // in the editor — size, font, colour, weight, alignment, position. Changes go to the slide's HTML as inline styles.
  function fmtMain() {
    var all = document.body.querySelectorAll('*');
    for (var k = 0; k < all.length; k++) all[k].__ei = k;
    var sel = null, on = true;
    var box = document.createElement('div'), mv = document.createElement('div');
    box.id = '__sel'; mv.id = '__mv'; mv.textContent = '\u2725';
    box.style.cssText = 'position:fixed;pointer-events:none;border:2px solid #1a73e8;z-index:2147483646;display:none;border-radius:3px;box-sizing:border-box';
    mv.style.cssText = 'position:fixed;z-index:2147483647;width:28px;height:28px;border-radius:50%;background:#1a73e8;color:#fff;font:17px/28px sans-serif;text-align:center;cursor:move;display:none;box-shadow:0 2px 8px rgba(0,0,0,.3);user-select:none';
    var rz = document.createElement('div'); rz.id = '__rz'; rz.title = 'اسحب لتكبير أو تصغير العنصر';
    rz.style.cssText = 'position:fixed;z-index:2147483647;width:18px;height:18px;border-radius:4px;background:#1a73e8;border:2px solid #fff;cursor:nwse-resize;display:none;box-shadow:0 2px 8px rgba(0,0,0,.35);box-sizing:border-box';
    document.body.appendChild(box); document.body.appendChild(mv); document.body.appendChild(rz);
    function hex(c) { var m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return '#000000'; return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(+m[i]).toString(16)).slice(-2); }).join(''); }
    function fitRect(el) {
      var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0) return r;
      var simple = !!el.textContent.trim() && !el.querySelector('img,svg,canvas,video,iframe,table,ul,ol,div,p,section,h1,h2,h3,h4,button,input');
      if (!simple) return r;
      var rg = document.createRange(); rg.selectNodeContents(el);
      var t = rg.getBoundingClientRect();
      if (!t.width || !t.height) return r;
      return { left: Math.max(r.left, t.left), top: Math.max(r.top, t.top), width: Math.min(r.width, t.width), height: Math.min(r.height, t.height) };
    }
    function place() {
      if (!sel || !sel.isConnected) { box.style.display = mv.style.display = rz.style.display = 'none'; return; }
      var r = fitRect(sel);
      box.style.display = mv.style.display = rz.style.display = 'block';
      box.style.left = r.left - 2 + 'px'; box.style.top = r.top - 2 + 'px'; box.style.width = r.width + 4 + 'px'; box.style.height = r.height + 4 + 'px';
      mv.style.left = Math.min(innerWidth - 30, Math.max(2, r.left - 14)) + 'px'; mv.style.top = Math.max(2, r.top - 32) + 'px';
      rz.style.left = Math.min(innerWidth - 20, Math.max(2, r.left + r.width - 9)) + 'px'; rz.style.top = Math.min(innerHeight - 20, Math.max(2, r.top + r.height - 9)) + 'px';
    }
    function info() {
      if (!sel) { parent.postMessage({ slidesSelect: null }, '*'); return; }
      var cs = getComputedStyle(sel);
      parent.postMessage({ slidesSelect: { i: sel.__ei, tag: sel.tagName, props: {
        fontSize: Math.round(parseFloat(cs.fontSize) * 10) / 10, color: hex(cs.color), bg: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : hex(cs.backgroundColor),
        width: Math.round(sel.getBoundingClientRect().width), fontFamily: cs.fontFamily, bold: +cs.fontWeight >= 600, italic: cs.fontStyle === 'italic', align: cs.textAlign
      } } }, '*');
    }
    function choose(el) {
      sel = el && el.__ei != null && el !== document.body ? el : null;
      place(); info();
    }
    window.__edSelect = choose;
    function emit(prop, value) { parent.postMessage({ slidesStyleEdit: { i: sel.__ei, tag: sel.tagName, prop: prop, value: value } }, '*'); }
    var PROPS = ['width', 'height', 'fontSize', 'color', 'fontFamily', 'fontWeight', 'fontStyle', 'textAlign', 'backgroundColor', 'translate'];
    addEventListener('message', function (e) {
      var d = e.data; if (!d) return;
      if (d.slidesSelectParent && sel) { var p = sel.parentElement; while (p && p.__ei == null) p = p.parentElement; if (p && p !== document.body) choose(p); return; }
      if (d.slidesDeselect) { choose(null); return; }
      if (d.slidesFmt && sel) {
        var f = d.slidesFmt;
        if (f.prop === '__reset') { PROPS.forEach(function (q) { if (sel.style[q]) { sel.style[q] = ''; emit(q, ''); } }); }
        else { sel.style[f.prop] = f.value; emit(f.prop, f.value); }
        place(); info();
      }
    });

    function reindex() {
      var a = document.getElementById('__edjs'), i = 0, k = 0;
      Array.prototype.forEach.call(document.body.querySelectorAll('*'), function (x) { if (x.id === '__sel' || x.id === '__mv' || x.id === '__rz' || x.id === '__ed') return; if (a && (a.compareDocumentPosition(x) & 4)) return; x.__ei = i++; });
      if (!window.__ED_NOTAG) {
        var SK = { SCRIPT: 1, STYLE: 1, TEMPLATE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
        var w = document.createTreeWalker(document.body, 4, { acceptNode: function (n) { if (!/\S/.test(n.data)) return 2; for (var p = n.parentNode; p && p !== document.body; p = p.parentNode) if (SK[p.nodeName]) return 2; return 1; } }), n;
        while ((n = w.nextNode())) { if (n.parentNode.id === '__ed' || n.parentNode.id === '__mv') continue; n.__si = k++; }
      }
    }
    addEventListener('message', function (e) {
      var d = e.data; if (!d) return;
      if (d.slidesInsert) {
        var tp = document.createElement('template'); tp.innerHTML = d.slidesInsert; var ne = tp.content.firstElementChild; if (!ne) return;
        var anchor = document.getElementById('__edjs'); document.body.insertBefore(ne, anchor); reindex(); choose(ne);
        parent.postMessage({ slidesInserted: { html: ne.outerHTML } }, '*');
      } else if (d.slidesRemove && sel) {
        var gone = { i: sel.__ei, tag: sel.tagName }; sel.remove(); choose(null); reindex(); parent.postMessage({ slidesRemoved: gone }, '*');
      }
    });
    addEventListener('click', function (e) {
      if (!on) return; var t = e.target.closest ? e.target.closest('img,a') : null;
      if (t && t.__ei != null) { e.preventDefault(); e.stopPropagation(); choose(t); }
    }, true);
    addEventListener('keydown', function (e) {
      if (!sel || e.target.id === '__ed' || e.key !== 'Delete') return;
      if (/INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
      e.preventDefault(); e.stopPropagation(); window.postMessage({ slidesRemove: 1 }, '*');
    }, true);
    var drag = null, rsz = null;
    rz.addEventListener('mousedown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      sel.style.maxWidth = 'none';
      rsz = { x: e.clientX, w: sel.getBoundingClientRect().width };
    }, true);
    addEventListener('mousemove', function (e) {
      if (!rsz || !sel) return;
      var w = Math.max(24, Math.round(rsz.w + e.clientX - rsz.x));
      sel.style.width = w + 'px'; if (sel.tagName === 'IMG') sel.style.height = 'auto'; place();
    }, true);
    addEventListener('mouseup', function () {
      if (rsz && sel) { emit('width', sel.style.width); if (sel.tagName === 'IMG') emit('height', 'auto'); rsz = null; info(); window.__edSkip = 1; setTimeout(function () { window.__edSkip = 0; }, 80); }
    }, true);
    mv.addEventListener('mousedown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var m = (sel.style.translate || '').match(/(-?[\d.]+)px\s+(-?[\d.]+)px/);
      drag = { x: e.clientX, y: e.clientY, ox: m ? +m[1] : 0, oy: m ? +m[2] : 0 };
    }, true);
    addEventListener('mousemove', function (e) {
      if (!drag || !sel) return;
      sel.style.translate = Math.round(drag.ox + e.clientX - drag.x) + 'px ' + Math.round(drag.oy + e.clientY - drag.y) + 'px'; place();
    }, true);
    addEventListener('mouseup', function () { if (drag && sel) { emit('translate', sel.style.translate); drag = null; window.__edSkip = 1; setTimeout(function () { window.__edSkip = 0; }, 80); } }, true);
    addEventListener('keydown', function (e) {
      if (!sel || e.target.id === '__ed' || !/^Arrow/.test(e.key) || !e.altKey) return;
      var st = e.shiftKey ? 10 : 1, m = (sel.style.translate || '').match(/(-?[\d.]+)px\s+(-?[\d.]+)px/), x = m ? +m[1] : 0, y = m ? +m[2] : 0;
      if (e.key === 'ArrowLeft') x -= st; if (e.key === 'ArrowRight') x += st; if (e.key === 'ArrowUp') y -= st; if (e.key === 'ArrowDown') y += st;
      e.preventDefault(); e.stopPropagation(); sel.style.translate = x + 'px ' + y + 'px'; emit('translate', sel.style.translate); place();
    }, true);
    addEventListener('message', function (e) { if (e.data && 'slidesEditMode' in e.data) { on = !!e.data.slidesEditMode; if (!on) choose(null); } });
    setInterval(place, 250);
  }

  function isFullDoc(h) { return /^\s*(<!doctype|<html[\s>])/i.test(h || ''); }


  // ---- "where am I" rail: deck.rail = [{id,name,color,ids:[slide ids]}] ----
  var RAIL_CSS =
    ".rail{position:fixed;left:0;right:0;bottom:0;height:9px;display:flex;gap:3px;padding:0 6px 3px;direction:rtl;z-index:50;pointer-events:none}" +
    ".rail i{display:block;height:6px;border-radius:3px;background:color-mix(in srgb,var(--rc) 22%,#fff);position:relative;overflow:hidden}" +
    ".rail i.done{background:var(--rc)}.rail i.cur b{position:absolute;inset:0 auto 0 0;right:0;width:var(--w);background:var(--rc);border-radius:3px;margin-inline-start:auto}" +
    ".rail i.cur{box-shadow:0 0 0 1.5px var(--rc);height:6px}" +
    ".whr{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:#3c4043;direction:rtl;white-space:nowrap}" +
    ".whr u{width:10px;height:10px;border-radius:50%;background:var(--rc);display:inline-block}.whr b{font-weight:700;color:var(--rc)}.whr s{text-decoration:none;color:#5f6368}";
  function railInfo(deck, s) {
    var rail = deck && deck.rail, slides = deck && deck.slides;
    if (!rail || !slides || !s || !s.id || s.id === 'cover') return null;
    var si = -1, k = 0, total = slides.length, gi = 0;
    slides.forEach(function (x, n) { if (x.id === s.id) gi = n + 1; });
    rail.forEach(function (r, n) { var p = r.ids.indexOf(s.id); if (p >= 0) { si = n; k = p + 1; } });
    if (si < 0) return null;
    var cur = rail[si];
    var strip = '<div class="rail" aria-hidden="true">' + rail.map(function (r, n) {
      var cls = n < si ? 'done' : n === si ? 'cur' : '';
      var w = n === si ? Math.round(100 * k / r.ids.length) + '%' : '100%';
      return '<i class="' + cls + '" style="--rc:' + r.color + ';flex:' + r.ids.length + '" title="' + esc(r.name) + '">' + (n === si ? '<b style="--w:' + w + '"></b>' : '') + '</i>';
    }).join('') + '</div>';
    var chip = '<span class="whr" style="--rc:' + cur.color + '"><u></u><span>' + esc(cur.name) + ' <b>' + k + ' من ' + cur.ids.length + '</b></span><s>• الشريحة ' + gi + ' من ' + total + '</s></span>';
    return { strip: strip, chip: chip };
  }

  // Build the iframe document for one slide.
  function slideDoc(s, ctx) {
    ctx = ctx || {};
    var deck = ctx.deck || {};
    var lang = deck.lang || 'ar', dir = deck.dir || (lang === 'ar' ? 'rtl' : 'ltr');
    var fontBase = (ctx.root || '') + 'assets/fonts/';
    var fd = ctx.fontData || global.__SLIDES_FONTS__;
    var base = BASE_CSS.replace(/%FONT%/g, fd ? '' : fontBase);
    if (fd) {
      // offline copy: fonts come inlined; a font that could not be inlined is dropped (no network calls)
      base = base.replace(/url\((plex-arabic-[a-z]+-\d+\.woff2)\)/g, function (m, f) { return 'url(' + (fd[f] || f) + ')'; });
      base = fd.ornev ? base.replace(/url\(https:\/\/ornev\.com[^)]+\)/, 'url(' + fd.ornev + ')') : base.replace(/@font-face\{font-family:'ORNEV Font'[^}]*\}/, '');
    }
    var baseHref = ctx.base ? '<base href="' + esc(new URL(ctx.base, location.href).href) + '">' : '';
    var keys = '<script>' + KEY_JS + '<\/script>';
    if (isFullDoc(s.html)) {
      // A complete document: inject only <base> and key forwarding, keep everything else as written.
      var d = String(s.html);
      var inject = baseHref + keys;
      if (ctx.editText) {
        var ed = '<script id="__edjs">window.__ED_NOTAG=1;' + EDIT_JS + '<\/script>';
        d = /<\/body>/i.test(d) ? d.replace(/<\/body>/i, ed + '</body>') : d + ed;
      }
      return /<head[^>]*>/i.test(d) ? d.replace(/<head[^>]*>/i, function (m) { return m + inject; }) : inject + d;
    }
    var railCss = '', railHtml = '', slideHtml = s.html || '';
    var rl = ctx.editText ? null : railInfo(deck, s); // the rail adds elements that are not in the slide source, so it stays out of the editor (element indices must match)
    if (rl) {
      railCss = RAIL_CSS; railHtml = rl.strip;
      slideHtml = slideHtml.replace(/<span class="dots">[\s\S]*?<\/span>/, rl.chip);
    }
    return '<!DOCTYPE html><html lang="' + esc(lang) + '" dir="' + esc(dir) + '"><head><meta charset="utf-8">' + baseHref +
      '<style>' + base + '</style>' +
      (deck.head || '') +
      (s.css ? '<style>' + s.css + '</style>' : '') + (railCss ? '<style>' + railCss + '</style>' : '') +
      keys + '</head><body class="slide-' + esc(s.id || '') + '">' +
      slideHtml + railHtml +
      (ctx.editText ? '<script id="__edjs">' + EDIT_JS + '<\/script>' : '') +
      (s.js ? '<script>' + closeScript(s.js) + '<\/script>' : '') +
      '</body></html>';
  }

  function frame(s, ctx, opts) {
    opts = opts || {};
    var doc = slideDoc(s, ctx);
    return '<iframe class="slide-frame" title="' + esc(plainTitle(s) || ('Slide ' + (((ctx && ctx.index) || 0) + 1))) + '"' +
      ' sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"' +
      (opts.lazy ? ' data-srcdoc="' + esc(doc) + '"' : ' srcdoc="' + esc(doc) + '"') +
      (opts.inert ? ' tabindex="-1" aria-hidden="true"' : '') + '></iframe>';
  }

  function slideHTML(s, ctx, opts) { return frame(s, ctx, opts); }
  function sectionHTML(s, ctx, opts) {
    var notes = s.notes ? '<aside class="notes">' + md(s.notes) + '</aside>' : '';
    var a = ' id="' + esc(s.id || ('slide-' + ((ctx && ctx.index) || 0))) + '"' + (s.transition ? ' data-transition="' + esc(s.transition) + '"' : '');
    return '<section' + a + '>' + frame(s, ctx, opts) + notes + '</section>';
  }
  function deckHTML(deck, base, root, opts) {
    return (deck.slides || []).map(function (s, i) { return sectionHTML(s, { deck: deck, index: i, base: base, root: root }, opts); }).join('\n');
  }
  function plainTitle(s) { return String((s && s.title) || '').replace(/\*\*|`/g, '').replace(/\n/g, ' '); }

  // Starter for a new slide (the editor's "Add slide").
  var NEW_SLIDE = {
    title: '',
    html: '<main class="slide">\n  <h1>عنوان الشريحة</h1>\n  <p>اكتب HTML هنا، أو ألصق صفحة HTML كاملة.</p>\n</main>',
    css: '.slide { padding: 64px; }\nh1 { font-weight: 500; font-size: 48px; margin: 0 0 16px; }',
    js: ''
  };

  global.SlideRender = {
    esc: esc, md: md, slideDoc: slideDoc, slideHTML: slideHTML, sectionHTML: sectionHTML,
    deckHTML: deckHTML, plainTitle: plainTitle, NEW_SLIDE: NEW_SLIDE, isFullDoc: isFullDoc
  };
})(typeof window !== 'undefined' ? window : this);
