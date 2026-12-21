/* Slides — presenter script: the speaker notes of every slide, as a Word file (.docx) or a page to print / save as PDF.
   One row per slide: number · picture of the slide and its title · the points to say (one point per sentence of the notes).
   Slide pictures come from SlidesDownload.capture (download.js). The .docx is written here with JSZip (assets/vendor/jszip.min.js). */
(function (g) {
  'use strict';
  var R = g.SlideRender;

  function T(k) { var I = g.Slidesi18n; return I ? I.t(k) : k; }
  function points(notes) {
    return String(notes || '').replace(/[*_`#>]+/g, '')
      .split(/\n+|(?<=[.!؟?])\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function rows(deck, shots, blank) {
    var slides = (deck.slides || []).filter(function (s) { return !(s.flags && s.flags.hidden); });
    return slides.map(function (s, i) {
      return { n: i + 1, title: R.plainTitle ? R.plainTitle(s) : (s.title || s.id), points: blank ? [] : points(s.notes), img: shots && shots[i] ? shots[i].url : null };
    });
  }
  function today() {
    try { return new Date().toLocaleDateString('ar-EG', { dateStyle: 'long' }); } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  // ---------- Word (.docx) ----------
  function x(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function run(text, o) {
    o = o || {};
    return '<w:r><w:rPr>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') +
      '<w:sz w:val="' + (o.sz || 22) + '"/><w:szCs w:val="' + (o.sz || 22) + '"/><w:rtl/></w:rPr><w:t xml:space="preserve">' + x(text) + '</w:t></w:r>';
  }
  function para(inner, o) {
    o = o || {};
    return '<w:p><w:pPr><w:bidi/>' + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') +
      '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 80 : o.after) + '"/>' +
      (o.ind ? '<w:ind w:start="' + o.ind + '" w:hanging="220"/>' : '') + '</w:pPr>' + inner + '</w:p>';
  }
  function cell(w, inner, fill) {
    return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>' : '') +
      '<w:vAlign w:val="top"/></w:tcPr>' + inner + '</w:tc>';
  }
  function picture(rid, id, cx, cy) {
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Slide ' + id + '"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="slide' + id + '.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>' +
      '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function makeDocx(deck, list, root, blank) {
    var load = g.JSZip ? Promise.resolve() : new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = root + 'assets/vendor/jszip.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
    return load.then(function () {
      var zip = new g.JSZip(), rels = [], W = [700, 3300, 5638], cx = 1980000, cy = Math.round(cx * 720 / 1280);
      var body = para(run(deck.title || '', { b: true, sz: 36 }), { after: 60 }) +
        para(run(T('scriptTitle') + ' • ' + today() + ' • ' + list.length + ' ' + T('slides'), { sz: 20, color: '6F6964' }), { after: 240 });
      var border = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="DADCE0"/><w:bottom w:val="single" w:sz="4" w:color="DADCE0"/><w:insideH w:val="single" w:sz="4" w:color="DADCE0"/><w:insideV w:val="single" w:sz="4" w:color="DADCE0"/><w:start w:val="single" w:sz="4" w:color="DADCE0"/><w:end w:val="single" w:sz="4" w:color="DADCE0"/></w:tblBorders>';
      var tbl = '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9638" w:type="dxa"/>' + border + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:start w:w="120" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:end w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        '<w:tblGrid>' + W.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' +
        '<w:tr><w:trPr><w:tblHeader/></w:trPr>' +
        cell(W[0], para(run('#', { b: true, sz: 20 }), { jc: 'center', after: 0 }), 'F1F3F4') +
        cell(W[1], para(run(T('scriptSlide'), { b: true, sz: 20 }), { after: 0 }), 'F1F3F4') +
        cell(W[2], para(run(blank ? T('scriptMine') : T('scriptSay'), { b: true, sz: 20 }), { after: 0 }), 'F1F3F4') + '</w:tr>';
      list.forEach(function (r, i) {
        var pic = '';
        if (r.img) {
          var rid = 'rIdImg' + (i + 1);
          zip.file('word/media/slide' + (i + 1) + '.jpeg', r.img.split(',')[1], { base64: true });
          rels.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/slide' + (i + 1) + '.jpeg"/>');
          pic = para(picture(rid, i + 1, cx, cy), { after: 60 });
        }
        var pts = blank ? para('', { after: 0 }) : (r.points.length ? r.points : ['—']).map(function (p) { return para(run('• ', { b: true, color: '1A73E8' }) + run(p), { after: 100 }); }).join('');
        tbl += '<w:tr><w:trPr><w:cantSplit/>' + (blank ? '<w:trHeight w:val="3000" w:hRule="atLeast"/>' : '') + '</w:trPr>' +
          cell(W[0], para(run(String(r.n), { b: true, sz: 32, color: '1A73E8' }), { jc: 'center', after: 0 })) +
          cell(W[1], pic + para(run(r.title, { b: true, sz: 20 }), { after: 0 })) +
          cell(W[2], pts) + '</w:tr>';
      });
      tbl += '</w:tbl>';
      var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">' +
        '<w:body>' + body + tbl + para('', { after: 0 }) +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1134" w:bottom="1000" w:left="1134" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>';
      var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
        '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="ar-EG" w:bidi="ar-EG"/></w:rPr></w:rPrDefault>' +
        '<w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:bidi/></w:pPr></w:style></w:styles>';
      zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
      zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
      zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + rels.join('') + '</Relationships>');
      zip.file('word/document.xml', doc);
      zip.file('word/styles.xml', styles);
      return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    });
  }

  // ---------- page to print / save as PDF ----------
  function printPage(deck, list, w, blank) {
    var e = R.esc;
    w = w || window.open('', '_blank');
    if (!w) return false;
    var html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + e(deck.title || '') + ' — ' + e(T('scriptTitle')) + '</title><style>' +
      '@page{size:A4;margin:14mm}body{font-family:"Noto Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif;color:#202124;margin:0;font-size:13px;line-height:1.7}' +
      'h1{font-size:22px;margin:0 0 2px;font-weight:600}.sub{color:#6F6964;margin:0 0 14px;font-size:12px}' +
      'table{width:100%;border-collapse:collapse}th{background:#F1F3F4;text-align:start;font-size:12px;padding:6px 8px;border:1px solid #DADCE0}' +
      'td{border:1px solid #DADCE0;padding:8px;vertical-align:top}tr{break-inside:avoid}thead{display:table-header-group}' +
      '.n{width:34px;text-align:center;font-size:20px;font-weight:600;color:#1A73E8}.s{width:200px}.s img{width:200px;border:1px solid #DADCE0;border-radius:4px;display:block;margin-bottom:4px}.s b{font-size:12px}' +
      '.bl{height:34mm;background-image:repeating-linear-gradient(transparent,transparent 8.5mm,#E3E5E8 8.5mm,#E3E5E8 8.9mm)}ul{margin:0;padding-inline-start:16px}li{margin:0 0 4px}li::marker{color:#1A73E8}</style></head><body>' +
      '<h1>' + e(deck.title || '') + '</h1><p class="sub">' + e(T('scriptTitle')) + ' • ' + e(today()) + ' • ' + list.length + ' ' + e(T('slides')) + '</p>' +
      '<table><thead><tr><th>#</th><th>' + e(T('scriptSlide')) + '</th><th>' + e(blank ? T('scriptMine') : T('scriptSay')) + '</th></tr></thead><tbody>' +
      list.map(function (r) {
        return '<tr><td class="n">' + r.n + '</td><td class="s">' + (r.img ? '<img src="' + r.img + '" alt="">' : '') + '<b>' + e(r.title) + '</b></td>' + (blank ? '<td class="bl"></td></tr>' : '<td><ul>' +
          (r.points.length ? r.points : ['—']).map(function (p) { return '<li>' + e(p) + '</li>'; }).join('') + '</ul></td></tr>');
      }).join('') + '</tbody></table><script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>';
    w.document.open(); w.document.write(html); w.document.close();
    return true;
  }

  // kind: 'docx' | 'print'. Calls back with progress like SlidesDownload.capture.
  function build(kind, deck, base, root, onProgress) {
    var blank = /-blank$/.test(kind); kind = kind.replace(/-blank$/, '');
    var D = g.SlidesDownload, win = null;
    if (kind === 'print') { win = window.open('', '_blank'); if (win) win.document.write('<p dir="rtl" style="font-family:sans-serif;padding:24px">' + T('dlWorking') + '</p>'); }
    var shots = D ? D.capture(deck, base, root, onProgress, { scale: 0.6 }).catch(function () { return null; }) : Promise.resolve(null);
    return shots.then(function (s) {
      var list = rows(deck, s, blank);
      if (kind === 'print') return { printed: printPage(deck, list, win, blank) };
      return makeDocx(deck, list, root, blank).then(function (blob) {
        D.save(blob, D.fileName(deck, 'docx').replace(/\.docx$/, blank ? '-notes-blank.docx' : '-script.docx'));
        return { saved: true };
      });
    });
  }

  g.SlidesScript = { build: build, points: points, rows: rows, makeDocx: makeDocx };
})(window);
