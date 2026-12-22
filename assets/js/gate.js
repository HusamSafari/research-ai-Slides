/* Slides — password screen in front of every page.
   This is a simple lock for a static site: it hides the pages until the password is typed and remembers it
   in this browser. It is NOT real security — the files themselves stay public on the server.
   For real protection put the site behind Cloudflare Access (Zero Trust → Access → Applications).
   To change the password: compute gateHash('slides:<new password>') (the code is 4 digits, entered in 4 boxes) in the browser console and replace HASHES. */
(function () {
  'use strict';
  var KEY = 'slides.gate';
  var HASHES = ['72e3f5ed4d8da96e'];
  function gateHash(s) {
    var a = 0x811c9dc5, b = 0x01000193;
    for (var i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619) >>> 0; b ^= s.charCodeAt(i); b = Math.imul(b + i, 2246822519) >>> 0; }
    return a.toString(16) + b.toString(16);
  }
  window.gateHash = gateHash;
  var store = { get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
                set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} } };
  if (window.__SLIDES_OFFLINE__ || HASHES.indexOf(store.get()) >= 0) return;

  var src = (document.currentScript && document.currentScript.src) || '';
  var root = src ? src.replace(/assets\/js\/gate\.js.*$/, '') : '/';
  var H = document.documentElement;
  H.classList.add('gate-locked');
  var css = document.createElement('style');
  css.textContent =
    "@font-face{font-family:'Gate Plex';font-weight:400;src:url(" + root + "assets/fonts/plex-arabic-arabic-400.woff2) format('woff2')}" +
    "html.gate-locked{overflow:hidden}html.gate-locked body>*:not(#slides-gate){visibility:hidden!important}" +
    "#slides-gate{position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;background:#F4F1EC;font-family:'ORNEV Font','Gate Plex','Plex Arabic',-apple-system,'Segoe UI',Tahoma,sans-serif;color:#2A2622;direction:rtl}" +
    "#slides-gate::before{content:'';position:absolute;inset:0;background:radial-gradient(1200px 600px at 85% -10%,#ECE7E0 0,transparent 60%),radial-gradient(900px 500px at 0% 110%,#E6EBE0 0,transparent 55%)}" +
    ".sg-card{position:relative;width:min(400px,90vw);background:#FFFEFB;border:1px solid #DDD7CF;border-bottom:3px solid #B8925A;border-radius:4px;padding:34px 32px 28px;display:flex;flex-direction:column;gap:14px;box-shadow:0 24px 60px -30px rgba(42,38,34,.45)}" +
    ".sg-brand{display:flex;align-items:center;gap:10px;font-size:20px;letter-spacing:.04em}.sg-brand img{width:30px;height:30px}" +
    ".sg-kick{font-size:13px;color:#7A5C2E;letter-spacing:.02em}.sg-card h1{margin:0;font-size:24px;font-weight:400}.sg-card p{margin:0;font-size:14px;color:#5A544E;line-height:1.7}" +
    ".sg-card label{display:flex;flex-direction:column;gap:6px;font-size:13px;color:#5A544E}" +
    ".sg-card .sg-otp{display:flex;gap:10px;justify-content:center;direction:ltr;margin-top:6px}" +
    ".sg-card .sg-otp input{width:56px;height:64px;font:inherit;font-size:28px;padding:0;border:1px solid #DDD7CF;border-radius:8px;background:#F4F1EC;color:#2A2622;direction:ltr;text-align:center;outline:none}" +
    ".sg-card input:focus{border-color:#35596A;box-shadow:0 0 0 3px rgba(53,89,106,.15)}" +
    ".sg-card button{font:inherit;font-size:16px;padding:11px;border:0;border-radius:4px;background:#F0CC71;color:#2A2622;cursor:pointer}.sg-card button:hover{background:#DEB068}" +
    ".sg-err{min-height:18px;font-size:13px;color:#B3261E}.sg-foot{font-size:12px;color:#857E77;text-align:center;direction:ltr}" +
    ".sg-shake{animation:sgshake .35s}@keyframes sgshake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}";
  (document.head || H).appendChild(css);

  function show() {
    var g = document.createElement('div'); g.id = 'slides-gate';
    g.innerHTML = '<form class="sg-card" autocomplete="off">' +
      '<div class="sg-brand"><img src="' + root + 'assets/img/favicon.svg" alt=""><span>MBA Slides</span></div>' +
      '<span class="sg-kick">منطقة خاصة · Private</span>' +
      '<h1>ادخل كلمة السر</h1><p>هذه المنصة خاصة. اكتب كلمة السر للمتابعة.</p>' +
      '<label>الرمز (4 أرقام) · Code<div class="sg-otp">' + [0,1,2,3].map(function(){return '<input type="password" inputmode="numeric" maxlength="1" pattern="[0-9]" autocomplete="off">';}).join('') + '</div></label>' +
      '<button type="submit">دخول · Enter</button><div class="sg-err" role="alert"></div>' +
      '<div class="sg-foot">Slides · static presentations</div></form>';
    document.body.appendChild(g);
    var f = g.querySelector('form'), boxes = [].slice.call(g.querySelectorAll('.sg-otp input')), err = g.querySelector('.sg-err');
    boxes[0].focus();
    function code() { return boxes.map(function (b) { return b.value; }).join(''); }
    function submit() {
      var h = gateHash('slides:' + code());
      if (HASHES.indexOf(h) >= 0) {
        store.set(h); H.classList.remove('gate-locked'); g.remove(); css.remove();
        window.dispatchEvent(new Event('resize'));
      } else {
        err.textContent = 'الرمز غير صحيح · Wrong code';
        boxes.forEach(function (b) { b.value = ''; }); boxes[0].focus();
        f.classList.remove('sg-shake'); void f.offsetWidth; f.classList.add('sg-shake');
      }
    }
    boxes.forEach(function (b, i) {
      b.addEventListener('input', function () {
        b.value = b.value.replace(/\D/g, '').slice(-1);
        if (b.value && i < 3) boxes[i + 1].focus();
        if (code().length === 4) submit();
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !b.value && i > 0) { boxes[i - 1].value = ''; boxes[i - 1].focus(); }
      });
      b.addEventListener('paste', function (e) {
        var t = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, 4);
        if (!t) return; e.preventDefault();
        boxes.forEach(function (x, k) { x.value = t[k] || ''; });
        if (t.length === 4) submit(); else boxes[t.length].focus();
      });
    });
    f.onsubmit = function (e) { e.preventDefault(); if (code().length === 4) submit(); };
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
