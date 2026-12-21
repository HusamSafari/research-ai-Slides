#!/usr/bin/env python3
"""Builds decks/odoo-cloud/deck.json — «Odoo والمنصات السحابية» v2 (Google Cloud style)."""
import json, sys, pathlib

OUT = pathlib.Path(sys.argv[1])
# GUARD: deck.json is now edited in the editor (it is the single source of truth). This generator is legacy:
# running it would overwrite every edit made there. It refuses unless you pass --force.
try:
    if json.loads(OUT.read_text()).get('source') == 'editor' and '--force' not in sys.argv:
        sys.exit('STOP: %s is edited in the editor (source=editor). This legacy generator would overwrite those edits. Use --force only if you really mean it.' % OUT)
except FileNotFoundError:
    pass
HEAD = (pathlib.Path(__file__).parent / 'head2.html').read_text()
TITLE = 'Odoo والمنصات السحابية'
PARTS = [('nile', 'شركة النيل'), ('before', 'قبل السحابة'), ('cloud', 'ما السحابة؟'), ('choice', 'الاختيار'), ('after', 'بعد: Odoo في النيل'), ('global', 'عند التوسع')]
PNAME = dict(PARTS)

ICON = {
 'server': '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
 'cloud': '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/>',
 'book': '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M4 16a4 4 0 0 1 4-4h10"/>',
 'pc': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 'usb': '<path d="M9 2h6v6H9zM7 8h10v9a5 5 0 0 1-10 0z"/><path d="M11 4v2M13 4v2"/>',
 'factory': '<path d="M3 21V10l6 4V10l6 4V6l6-3v18z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
 'box': '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
 'store': '<path d="M4 10v10h16V10M3 6l2-3h14l2 3v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M10 20v-5h4v5"/>',
 'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 'users': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
 'phone': '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 'chart': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 'money': '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
 'lock': '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 'wifi': '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01"/>',
 'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 'link': '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 'ship': '<path d="M3 15h18l-2 5H5zM6 15V9h12v6M9 9V5h6v4"/>',
 'flag': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 'warn': '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
 'code': '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
 'doc': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
 'pin': '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 'up': '<path d="M3 17 9 11l4 4 8-8M15 7h6v6"/>',
 'db': '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
}
def svg(n): return f'<svg viewBox="0 0 24 24">{ICON[n]}</svg>'
def ic(n): return f'<div class="ic">{svg(n)}</div>'

SLIDES = []
def S(id, title, part, html, css='', js='', notes='', foot=True):
    dots = ''.join(f'<i class="{"on" if k == part else ""}"></i>' for k, _ in PARTS)
    ft = f'<footer class="ft"><span>{TITLE} • {PNAME[part]}</span><span class="dots">{dots}</span></footer>' if foot else ''
    SLIDES.append({'id': id, 'title': title, 'html': f'<main class="s p-{part}">\n{html.strip()}\n{ft}\n</main>',
                   'css': css.strip(), 'js': js.strip(), 'notes': notes.strip()})

def hd(part, step, title, lead=None):
    c = f'<div class="crumb"><span class="pill">{PNAME[part]}</span>' + (f'<i>›</i><span>{step}</span>' if step else '') + '</div>'
    return f'<header class="col" style="gap:4px">{c}<h1>{title}</h1>' + (f'<p class="lead">{lead}</p>' if lead else '') + '</header>'

def nc(title, body, color='', head='على شركة النيل'):
    return f'<aside class="nc {color} rise" style="--d:4"><div class="h">{head}</div><h3>{title}</h3>{body}</aside>'
def m(label, val): return f'<div class="m"><span>{label}</span><b>{val}</b></div>'

def tbl(head, rows, cls='tbl', hl=None):
    h = ''.join(f'<th>{x}</th>' for x in head)
    b = ''.join((f'<tr class="hl">' if hl is not None and i == hl else '<tr>') + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for i, r in enumerate(rows))
    return f'<table class="{cls}"><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'

ASSUME = '<p class="tiny">* أرقام شركة النيل افتراضية للتوضيح، وليست بيانات شركة حقيقية.</p>'

# =============================================================================== 1 cover
S('cover', TITLE, 'nile', '''
<div class="cv-top rise"><img src="img/academy-logo.png" alt="الأكاديمية العربية للعلوم الإدارية والمالية والمصرفية"></div>
<div class="cv">
  <div class="col" style="gap:18px;max-width:640px">
    <div class="row rise" style="gap:6px"><i class="gb" style="background:#4285F4"></i><i class="gb" style="background:#EA4335"></i><i class="gb" style="background:#FBBC04"></i><i class="gb" style="background:#34A853"></i></div>
    <p class="rise" style="--d:1;font-size:17px;color:var(--g7)">إدارة حلول الأعمال السحابية (<span class="num">1505</span>) • الفصل الدراسي الأول <span class="num">2026/2027</span> • التكليف الأول</p>
    <h1 class="rise" style="--d:2;font-size:60px;line-height:1.2;font-weight:400"><span class="en">Odoo</span> والمنصات السحابية</h1>
    <p class="lead rise" style="--d:3;font-size:24px">رحلة شركة النيل: من الدفاتر إلى الفلاشة والدونجل… ثم إلى السحابة</p>
    <div class="row rise" style="--d:4;gap:36px;margin-top:20px">
      <div><span class="small">إشراف</span><br><span style="font-size:20px">د. أحمد السداوي</span><br><span class="tiny">الأكاديمية العربية للعلوم الإدارية والمالية والمصرفية</span></div>
      <div><span class="small">إعداد</span><br><span style="font-size:20px">حسام سفاري</span><br><span class="tiny">الرقم الأكاديمي: <span class="num">22610112033</span></span></div>
    </div>
  </div>
  <div class="cvart" aria-hidden="true">
    <div class="ring r1"></div><div class="ring r2"></div>
    <div class="nd pop" style="--d:3;top:40px;right:150px">''' + svg('book') + '''<span>دفاتر</span></div>
    <div class="nd pop" style="--d:4;top:160px;right:20px">''' + svg('pc') + '''<span>كمبيوتر</span></div>
    <div class="nd pop" style="--d:5;top:300px;right:60px">''' + svg('usb') + '''<span>فلاشة / دونجل</span></div>
    <div class="nd big pop" style="--d:6;top:170px;right:200px">''' + svg('cloud') + '''<span>السحابة</span></div>
  </div>
</div>''', css='''
.cv-top{display:flex;justify-content:flex-end;margin:-8px 0 -10px}.cv-top img{height:78px;width:auto;display:block}
.cv{flex:1;display:flex;align-items:center;justify-content:space-between}
.gb{width:34px;height:6px;border-radius:3px;display:block}
.cvart{position:relative;width:470px;height:440px}
.ring{position:absolute;border-radius:50%;border:1.5px dashed #AECBFA}
.r1{width:400px;height:400px;top:10px;left:30px}.r2{width:260px;height:260px;top:90px;left:100px;border-color:#D2E3FC}
.nd{position:absolute;background:#fff;border-radius:14px;box-shadow:var(--sh2);padding:12px 16px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:14px;color:var(--g7)}
.nd svg{width:30px;height:30px;stroke:#5F6368;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.nd.big{background:#1A73E8;color:#fff;padding:22px 30px}.nd.big svg{stroke:#fff;width:46px;height:46px}
''', notes='أهلًا بيكم. أنا حسام سفاري، وعندي خلفية برمجية. هنمشي النهارده مع شركة واحدة: شركة النيل. هنشوف إزاي كانت شغالة بالدفاتر، وبعدين كمبيوتر في كل فرع والداتا بتتنقل بالفلاشة والدونجل، ولحد ما وصلت للكلاود وOdoo — وإمتى Odoo مش هيكفيها.', foot=False)

# =============================================================================== 2 agenda (filled in at the end, from the real slides)
S('agenda', 'خريطة العرض: الرحلة في 6 محطات', 'nile', '@@AGENDA@@', notes='@@AGENDA_NOTES@@')

# =============================================================================== 3 Al Nile profile
S('nile', 'شركة النيل', 'nile', hd('nile', 'تعريف', 'شركة النيل: تشتري من مصانع مصرية… وتبيع في فروعها داخل مصر') + '''
<div class="g6 rise" style="--d:1">
  <div class="kpi"><span>فروع بيع</span><b class="num">5</b><small>القاهرة، الجيزة، الإسكندرية، المنصورة، أسيوط</small></div>
  <div class="kpi"><span>مخزن رئيسي</span><b class="num">1</b><small>العبور</small></div>
  <div class="kpi"><span>موردين محليين</span><b class="num">14</b><small>مصانع ملابس مصرية</small></div>
  <div class="kpi"><span>الموظفون</span><b class="num">38</b><small>منهم نحو 20 مستخدمًا للنظام</small></div>
  <div class="kpi"><span>أصناف (موديل × مقاس × لون)</span><b class="num">2,400</b><small>صيفي وشتوي ومدارس</small></div>
  <div class="kpi"><span>مبيعات شهرية</span><b class="num">≈2.5M</b><small>جنيه مصري</small></div>
</div>
<div class="row grow" style="gap:16px">
  <div class="board grow" style="padding:22px 26px">
    <div class="pf">
      <svg class="wires" data-pairs="pa>pw[goods tok],pb>pw[goods tok],pc>pw[goods tok],pw>p1[goods tok],pw>p2[goods tok],pw>p3[goods tok],p1>pz[goods],p2>pz[goods],p3>pz[goods]"></svg>
      <div class="col" style="gap:14px">
        <div class="fn" id="pa"><span class="em">''' + svg('factory') + '''</span><span class="t">مصنع المحلة<small>قطن وتيشيرتات</small></span></div>
        <div class="fn" id="pb"><span class="em">''' + svg('factory') + '''</span><span class="t">مصنع شبرا الخيمة<small>بناطيل وجينز</small></span></div>
        <div class="fn" id="pc"><span class="em">''' + svg('factory') + '''</span><span class="t">مصنع العاشر<small>ملابس أطفال</small></span></div>
      </div>
      <div class="fn" id="pw" style="padding:14px 16px"><span class="em">''' + svg('box') + '''</span><span class="t">المخزن الرئيسي<small>استلام وتوزيع</small></span></div>
      <div class="col" style="gap:14px">
        <div class="fn" id="p1"><span class="em">''' + svg('store') + '''</span><span class="t">فرع القاهرة</span></div>
        <div class="fn" id="p2"><span class="em">''' + svg('store') + '''</span><span class="t">فرع الإسكندرية</span></div>
        <div class="fn" id="p3"><span class="em">''' + svg('store') + '''</span><span class="t">+ 3 فروع أخرى</span></div>
      </div>
      <div class="fn" id="pz"><span class="em">''' + svg('users') + '''</span><span class="t">الزبون<small>السوق المصري</small></span></div>
    </div>
  </div>
  ''' + nc('100% سوق محلي', '<ul><li>تشتري <b>بالجنيه</b> من مصانع مصرية</li><li>لا استيراد ولا جمارك ولا حاويات</li><li>تبيع بالتجزئة في فروعها</li></ul><p style="font-size:14px;opacity:.85">نقطة مهمة نعود إليها في النهاية، عندما تفكر الشركة في الاستيراد.</p>') + '''
</div>''' + ASSUME, css='''
.pf{position:relative;height:100%;display:grid;grid-template-columns:auto 1fr auto 1fr auto 1fr auto;align-items:center}
.pf>:nth-child(2){grid-column:1}.pf>:nth-child(3){grid-column:3}.pf>:nth-child(4){grid-column:5}.pf>:nth-child(5){grid-column:7}
.pf .col{display:flex;flex-direction:column}
''', notes='شركة النيل مثال افتراضي: شركة ملابس، بتشتري من 14 مصنع مصري — المحلة وشبرا الخيمة والعاشر — البضاعة بتدخل مخزن العبور ومنه للخمس فروع. 38 موظف، و2,400 صنف لو حسبنا كل مقاس ولون. أهم نقطة: الشركة 100% محلية، مفيش استيراد.')

# =============================================================================== 4 BEFORE dashboard (interactive)
def before_board(prefix, cloud=False):
    p = prefix
    br = [('القاهرة', '5 موظفين'), ('الجيزة', '5 موظفين'), ('الإسكندرية', '5 موظفين'), ('المنصورة', '4 موظفين'), ('أسيوط', '4 موظفين')]
    brs = ''.join(f'<div class="fn" id="{p}b{i}" data-info="فرع {n}: {e} • نحو {s} ألف جنيه مبيعات شهرية"><span class="em">{svg("store")}</span><span class="t">فرع {n}</span><span class="nb">{"" }</span></div>'
                  for i, ((n, e), s) in enumerate(zip(br, [700, 550, 500, 400, 350])))
    fac = ''.join(f'<div class="fn" id="{p}f{i}" data-info="{d}"><span class="em">{svg("factory")}</span><span class="t">{n}</span></div>'
                  for i, (n, d) in enumerate([('مصنع المحلة', 'مورد قطن وتيشيرتات • فاتورة ورقية مع كل شحنة'), ('مصنع شبرا', 'مورد بناطيل وجينز • فاتورة ورقية'), ('مصنع العاشر', 'مورد ملابس أطفال • فاتورة ورقية')]))
    goods = ','.join([f'{p}f{i}>{p}wh[goods]' for i in range(3)] + [f'{p}wh>{p}b{i}[goods]' for i in range(5)])
    if not cloud:
        data = ','.join([f'{p}b{i}>{p}hq[paper tok st1 e-{p}b{i}]' for i in range(5)] + [f'{p}wh>{p}hq[paper tok st1 e-{p}wh]'] +
                        [f'{p}b{i}>{p}hq[usb tok st2 e-{p}b{i}]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st2 e-{p}wh]'])
        hq = f'<div class="fn" id="{p}hq" data-info="الإدارة والحسابات: محاسبان يجمعان أرقام الفروع والمخزن"><span class="em">{svg("users")}</span><span class="t">الإدارة والحسابات<small class="hqs">تجميع يدوي</small></span></div>'
    else:
        data = ','.join([f'{p}b{i}>{p}hq[usb tok st2]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st2]'] +
                        [f'{p}b{i}>{p}hq[cloud tok st4]' for i in range(5)] + [f'{p}wh>{p}hq[cloud tok st4]'] +
                        [f'{p}f{i}>{p}hq[cloud dash st4]' for i in range(3)] + [f'{p}hq>{p}ow[cloud tok st4]'])
        hq = (f'<div class="fn" id="{p}hq" data-info="قاعدة بيانات واحدة: المبيعات والمخزون والمشتريات والحسابات"><span class="em">{svg("cloud")}</span><span class="t"><span class="hqn">Odoo على السحابة</span><small class="hqs">قاعدة بيانات واحدة</small></span></div>'
              f'<div class="fn st4only" id="{p}ow" data-info="يتابع المالك الإجمالي لحظة بلحظة من الهاتف"><span class="em">{svg("phone")}</span><span class="t">موبايل المالك<small>لحظي</small></span></div>')
    return f'''<div class="board fb grow" data-st="{4 if cloud else 1}">
  <svg class="wires" data-pairs="{goods},{data}"></svg>
  <div class="fcol">{fac}</div>
  <div class="fcol"><div class="fn" id="{p}wh" data-info="مخزن العبور: 5 موظفين • يستلم من المصانع ويوزّع على الفروع"><span class="em">{svg("box")}</span><span class="t">مخزن العبور</span><span class="nb"></span></div></div>
  <div class="fcol">{brs}</div>
  <div class="fcol" style="gap:30px">{hq}</div>
  <div class="legend"><span><i style="background:#BDC1C6"></i>بضاعة</span><span class="lg-paper"><i style="background:#F9AB00"></i>ورق / تليفون</span><span class="lg-usb"><i style="background:#E8710A"></i>فلاشة / دونجل</span><span class="lg-cloud"><i style="background:#1A73E8"></i>سحابة لحظية</span></div>
</div>'''

BOARD_CSS = '''
.fb{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;align-items:center;padding:18px 20px 34px;column-gap:44px}
.fcol{display:flex;flex-direction:column;gap:10px;justify-content:center;z-index:2}
.fb .fn{font-size:14px}
.legend{position:absolute;bottom:8px;inset-inline-start:16px;display:flex;gap:14px;font-size:12px;color:var(--g7);z-index:3}
.legend span{display:flex;align-items:center;gap:5px}.legend i{width:14px;height:4px;border-radius:2px;display:block}
.fb[data-st="1"] svg.wires :is(.st2,.st4),.fb[data-st="2"] svg.wires :is(.st1,.st4),.fb[data-st="4"] svg.wires :is(.st1,.st2){opacity:0}
.fn.inc{border-color:#D93025;box-shadow:0 0 0 4px #FCE8E6}.fn.inc .em{background:#FCE8E6}.fn.inc .em svg{stroke:#D93025}
.fb svg.wires path.hit{stroke:#D93025!important;stroke-dasharray:3 6!important;animation:none!important;opacity:1!important}
.fb:not([data-st="4"]) .st4only{opacity:.25}
.info{font-size:14px;color:var(--g7);min-height:22px}
.mt{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center}
.mt span{font-size:14px;color:var(--g7)}.mt b{font-size:18px;font-weight:500;color:var(--g9);text-align:left}
.mt .bar{grid-column:1/3}
'''
STAGES_JS = '''
var board=document.querySelector('.fb'),btns=document.querySelectorAll('.seg button');
function fmtBadges(st){
  var b={1:['دفتر'],2:['كمبيوتر + فلاشة'],4:['Odoo POS']}[st];
  document.querySelectorAll('.fb .fn .nb').forEach(function(n){n.textContent=b[0]});
}
document.querySelectorAll('.fb .fn').forEach(function(n){n.onclick=function(){document.querySelectorAll('.fb .fn').forEach(function(x){x.classList.remove('sel')});n.classList.add('sel');document.getElementById('info').textContent=n.dataset.info||''}});
'''

BP = json.loads(open(pathlib.Path(__file__).parent / 'before_parts.json').read())
S('before', 'قبل السحابة — داشبورد', 'before', BP['html'].replace('@@BOARD@@', before_board('x')) + ASSUME, css=BOARD_CSS + BP['css'], js=STAGES_JS + BP['js'], notes=BP['notes'])

# =============================================================================== 5 the need
S('need', 'لماذا بحثت النيل عن حل؟', 'before', hd('before', 'الاحتياج', 'لماذا بدأت النيل تبحث عن حل؟ لأن «يومًا» صار كثيرًا', 'حتى مع الفلاشة تصل المعلومة متأخرة يومًا… وفي تجارة الملابس لهذا اليوم ثمن') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow" style="gap:12px">
    <div class="g3">
      <div class="card top rise" style="--d:1"><span class="small">مبيعات ضائعة</span><b class="num" style="font-size:34px;color:#E37400">12%</b><p>من طلبات العملاء على مقاس غير متوفر في الفرع… ومتوفر في فرع آخر</p></div>
      <div class="card top rise" style="--d:2"><span class="small">بضاعة راكدة آخر الموسم</span><b class="num" style="font-size:34px;color:#E37400">18%</b><p>أُرسلت إلى الفرع الخطأ لأن القرار بُني على أرقام الأمس</p></div>
      <div class="card top rise" style="--d:3"><span class="small">محاسبان للتجميع فقط</span><b class="num" style="font-size:34px;color:#E37400">2</b><p>عملهما نقل الأرقام من ملف إلى آخر</p></div>
    </div>
    <div class="card rise" style="--d:4"><h3>المتطلبات التي يجب أن يحققها أي حل</h3>
      <div class="g2" style="gap:8px 20px;margin-top:6px">
        <div class="req"><span class="num">R1</span>تجميع المبيعات <b>لحظيًا</b> بدلًا من يوم</div>
        <div class="req"><span class="num">R2</span>رصيد <b>موحّد</b> للمخزن والفروع</div>
        <div class="req"><span class="num">R3</span>طلب تحويل البضاعة في <b>دقائق</b></div>
        <div class="req"><span class="num">R4</span>تكلفة <b>تناسب حجم الشركة</b> دون مصروفات كبيرة مقدمًا</div>
        <div class="req"><span class="num">R5</span>فاتورة إلكترونية متوافقة مع <b>مصلحة الضرائب</b></div>
        <div class="req"><span class="num">R6</span>متابعة المالك لكل ذلك من <b>الهاتف</b></div>
      </div></div>
  </div>
  ''' + nc('المشكلة ليست في البرامج', '<p>لدى كل فرع كمبيوتر بالفعل، لكن <b>لا يوجد اتصال</b> بين الأجهزة.</p>' + m('سرعة وصول المعلومة اليوم', 'يوم واحد') + m('المطلوب', 'لحظي') + '<p style="font-size:14px;opacity:.85">تُقيَّم الحلول كلها بالمتطلبات R1–R6.</p>', 'amber', 'الخلاصة') + '''
</div>''' + ASSUME, css='.req{font-size:16px}.req span{margin-inline-end:8px;background:var(--yellow-l);color:var(--yellow-d);border-radius:6px;padding:0 8px;font-size:13px}', notes='حتى مع الفلاشة: 12% من الزباين بيطلبوا مقاس مش موجود عندهم وهو موجود في فرع تاني، و18% بضاعة بتركد آخر الموسم، واتنين محاسبين شغلهم نقل أرقام. فطلعنا 6 طلبات — R1 لـ R6 — وهنقيّم بيها أي حل.')

# =============================================================================== 6 options
S('options', 'الحلول المتاحة', 'cloud', hd('cloud', 'الحلول', 'اقتراح: «نحتاج إلى منظومة حاسوبية»… فما الحلول المتاحة؟', 'السحابة أحد الحلول، لا الحل الوحيد') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow" style="gap:12px">
''' + tbl(['', 'أ) الاستمرار بالفلاشة والدونجل', 'ب) سيرفر في المقر + شبكة', 'ج) السحابة'], [
  ['الفكرة', 'برامج منفصلة في الفروع', 'سيرفر لدينا تتصل به الفروع', 'نظام لدى مزوّد يُفتح عبر الإنترنت'],
  ['R1 تجميع لحظي', '<span class="chip no">لا</span>', '<span class="chip ok">نعم</span>', '<span class="chip ok">نعم</span>'],
  ['R2 رصيد موحّد', '<span class="chip no">لا</span>', '<span class="chip ok">نعم</span>', '<span class="chip ok">نعم</span>'],
  ['R3 تحويل في دقائق', '<span class="chip no">لا</span>', '<span class="chip ok">نعم</span>', '<span class="chip ok">نعم</span>'],
  ['R4 دون دفعة مقدمة كبيرة', '<span class="chip ok">نعم</span>', '<span class="chip no">لا — سيرفر وشبكة وIT</span>', '<span class="chip ok">اشتراك شهري</span>'],
  ['R6 من الموبايل', '<span class="chip no">لا</span>', '<span class="chip mid">ممكن بـ VPN</span>', '<span class="chip ok">نعم</span>'],
  ['المسؤول عن الصيانة', 'نحن', 'نحن (موظف IT)', 'المزوّد']], hl=None) + '''
  </div>
  ''' + nc('لماذا تفوّقت السحابة؟', '<p>الحلان (ب) و(ج) يحققان التجميع اللحظي، لكن (ب) يحتاج إلى <b>دفعة مقدمة وموظف IT</b>.</p>' + m('حلول تحقق R1–R3', '2 من 3') + m('دون دفعة مقدمة كبيرة', 'السحابة') + '<p style="font-size:14px;opacity:.85">قبل القرار: ما السحابة؟</p>') + '''
</div>''', css='.tbl td:not(:first-child){text-align:center}.tbl th:not(:first-child){text-align:center}', notes='الحلول تلاتة: نفضل على الفلاشة، أو نجيب سيرفر في المقر ونربط الفروع بيه، أو الكلاود. أول حل مش بيحقق اللحظي. التاني بيحققه بس محتاج فلوس مقدمة وموظف IT. التالت هو الكلاود — فتعالوا نفهمه.')

# =============================================================================== 7 what is cloud
S('cloud-what', 'ما السحابة؟', 'cloud', hd('cloud', '1 من 4', 'ما الحوسبة السحابية (الكلاود)؟', 'بدلًا من شراء سيرفر ووضعه في المقر… نستأجر قدرة تشغيل وتخزين وبرامج من مزوّد، ونستخدمها عبر الإنترنت') + '''
<div class="row grow" style="gap:16px">
  <div class="board grow cw">
    <svg class="wires" data-pairs="c1>dc[cloud tok],c2>dc[cloud tok],c3>dc[cloud tok],c4>dc[cloud tok],dc>c5[cloud tok]"></svg>
    <div class="fcol" style="gap:16px">
      <div class="fn" id="c1"><span class="em">''' + svg('store') + '''</span><span class="t">كاشير فرع القاهرة<small>متصفح</small></span></div>
      <div class="fn" id="c2"><span class="em">''' + svg('store') + '''</span><span class="t">كاشير فرع أسيوط<small>متصفح</small></span></div>
      <div class="fn" id="c3"><span class="em">''' + svg('box') + '''</span><span class="t">أمين المخزن<small>تابلت + باركود</small></span></div>
      <div class="fn" id="c4"><span class="em">''' + svg('users') + '''</span><span class="t">المحاسب<small>لابتوب</small></span></div>
    </div>
    <div class="fcol"><div class="dc pop" id="dc" style="--d:2">''' + svg('cloud') + '''<b>مركز بيانات المزوّد</b><span>سيرفرات • تخزين • نسخ احتياطي • تحديثات</span></div></div>
    <div class="fcol"><div class="fn" id="c5"><span class="em">''' + svg('phone') + '''</span><span class="t">موبايل المالك<small>من أي مكان</small></span></div></div>
    <div class="anal rise" style="--d:5">⚡ مثل الكهرباء: لا نبني محطة في المتجر… بل نشترك وندفع بقدر الاستهلاك</div>
  </div>
  ''' + nc('الحلقة المفقودة', '<p>الأجهزة التي كانت جزرًا منفصلة أصبحت تتصل <b>بالسيرفر نفسه</b> في اللحظة نفسها.</p>' + m('الفلاشة', 'تُلغى') + m('المندوب', 'يعود لعمله الأصلي') + m('المطلوب في الفرع', 'إنترنت + متصفح')) + '''
</div>''', css='''
.cw{display:grid;grid-template-columns:auto 1fr auto;align-items:center;padding:24px 30px 60px;column-gap:60px}
.cw .fcol{align-items:center}
.dc{background:#1A73E8;color:#fff;border-radius:18px;padding:22px 26px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;box-shadow:var(--sh2);position:relative;z-index:2}
.dc svg{width:54px;height:54px;stroke:#fff;fill:none;stroke-width:1.5}.dc b{font-size:19px}.dc span{font-size:13px;opacity:.9}
.anal{position:absolute;bottom:14px;inset-inline:24px;background:var(--yellow-l);color:var(--yellow-d);border-radius:10px;padding:8px 14px;font-size:15px;z-index:3}
.fcol{display:flex;flex-direction:column;gap:10px;z-index:2}
''', notes='الكلاود ببساطة: بدل سيرفر عندنا، المزوّد عنده مركز بيانات، وكل الأجهزة — الكاشير والمخزن والمحاسب والمالك — بتكلمه في نفس اللحظة عن طريق النت. زي الكهرباء. ودي بالظبط الوصلة اللي كانت ناقصة عند النيل.')

# =============================================================================== 8 IaaS/PaaS/SaaS interactive
S('cloud-terms', 'IaaS وPaaS وSaaS', 'cloud', hd('cloud', '2 من 4', 'المصطلحات: IaaS وPaaS وSaaS', 'كلما اتجهنا نحو SaaS زادت المسؤوليات التي يتولاها المزوّد') + '''
<div class="row grow" style="gap:16px">
  <div class="ly grow">
    <div class="lyc" data-k="0"><h2 class="en">IaaS</h2><p class="small">بنية تحتية: سيرفر فارغ</p><div class="layers"></div><span class="chip">AWS • Azure • Google Cloud • Huawei</span></div>
    <div class="lyc" data-k="1"><h2 class="en">PaaS</h2><p class="small">منصة: نرفع عليها الكود</p><div class="layers"></div><span class="chip">Odoo.sh • Google App Engine</span></div>
    <div class="lyc on" data-k="2"><h2 class="en">SaaS</h2><p class="small">برنامج جاهز عبر المتصفح</p><div class="layers"></div><span class="chip">Odoo Online • Gmail</span></div>
  </div>
  <aside class="nc rise" style="--d:4"><div class="h">على شركة النيل</div><h3 id="lt"></h3><p id="ld"></p><div id="lm"></div></aside>
</div>
<div class="row small" style="gap:18px"><span><i class="dot" style="background:#1A73E8"></i> يديره المزوّد</span><span><i class="dot" style="background:#DADCE0"></i> نديره نحن</span></div>''', css='''
.ly{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.lyc{background:#fff;border-radius:14px;box-shadow:var(--sh1);padding:16px;display:flex;flex-direction:column;gap:8px;cursor:pointer;border:2px solid transparent;transition:all .25s}
.lyc.on{border-color:var(--blue);box-shadow:var(--sh2)}
.lyc h2{text-align:right;font-size:28px;font-weight:400}
.layers{display:flex;flex-direction:column;gap:5px;flex:1}
.layers i{font-style:normal;font-size:14px;padding:6px 12px;border-radius:8px;background:var(--g2);color:var(--g9);transition:all .3s}
.layers i.pv{background:var(--blue);color:#fff}
.lyc .chip{align-self:flex-start;font-size:12px}
''', js='''
var L=['التطبيق','البيانات','بيئة التشغيل','نظام التشغيل','السيرفرات','الشبكة ومركز البيانات'];
var P=[[4,5],[2,3,4,5],[0,2,3,4,5]];
var T=[['IaaS: لا يناسبنا','سيرفر فارغ: علينا تثبيت النظام وتأمينه وتحديثه، وهذا يحتاج إلى مبرمج أو موظف IT طوال الوقت.',[['تجهيز','أسابيع'],['يحتاج IT','نعم']]],
 ['PaaS: إن توفر لدينا مبرمج','منصة جاهزة نرفع عليها Odoo بتعديلاتنا، وتناسب من يريد برمجة إضافات خاصة.',[['تجهيز','أيام'],['يحتاج مبرمج','غالبًا']]],
 ['SaaS: ما تحتاجه النيل','برنامج جاهز: نفتح المتصفح ونبدأ العمل، ويتولى المزوّد السيرفرات والتحديثات والنسخ الاحتياطي.',[['تجهيز','ساعات'],['يحتاج IT','لا']]]];
function sel(k){document.querySelectorAll('.lyc').forEach(function(c,j){c.classList.toggle('on',j===k);
 c.querySelector('.layers').innerHTML=L.map(function(n,i){return '<i class="'+(P[j].indexOf(i)>=0?'pv':'')+'">'+(i==1&&j==2?'البيانات (ملكنا)':n)+'</i>'}).join('')});
 document.getElementById('lt').textContent=T[k][0];document.getElementById('ld').textContent=T[k][1];
 document.getElementById('lm').innerHTML=T[k][2].map(function(r){return '<div class="m" style="margin-top:8px"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>'}).join('');}
document.querySelectorAll('.lyc').forEach(function(c,j){c.onclick=function(){sel(j)}});sel(2);
''', notes='الكلاود ليه 3 مستويات. IaaS سيرفر فاضي ونعمل كل حاجة. PaaS منصة نرفع عليها الكود — Odoo.sh مثال. SaaS برنامج جاهز — Odoo Online. الأزرق هو اللي المزوّد بيشيله. النيل مالهاش فريق IT، فـ SaaS هو المناسب.')

# =============================================================================== 9 cloud cost (interactive chart)
S('cloud-cost', 'السحابة بالأرقام', 'cloud', hd('cloud', '3 من 4', 'السحابة بالأرقام: سيرفر لدينا أم اشتراك؟', 'التكلفة المتراكمة على 3 سنوات') + '''
<div class="row grow" style="gap:16px">
  <div class="card grow" style="padding:14px 18px">
    <div class="row" style="justify-content:space-between;align-items:center">
      <label class="row" style="gap:10px;align-items:center;font-size:15px">عدد المستخدمين <b id="uv" class="num" style="font-size:22px;color:var(--blue)">20</b><input id="u" type="range" min="10" max="60" value="20" style="width:200px;accent-color:#1A73E8"></label>
      <div class="row small" style="gap:16px"><span><i class="dot" style="background:#E37400"></i> سيرفر في المقر</span><span><i class="dot" style="background:#1A73E8"></i> السحابة (Odoo Standard)</span></div>
    </div>
    <svg id="ch" viewBox="0 0 760 330" style="width:100%;flex:1"></svg>
    <p class="tiny">افتراضات للتوضيح: سيرفر وشبكة وتنفيذ 500 ألف ج مقدمًا + موظف IT وصيانة 23 ألف ج/شهر. السحابة: تنفيذ مع شريك 150 ألف ج + 7.25$ للمستخدم أول سنة و8.95$ بعدها (أسعار Odoo في مصر) × 50 ج للدولار (افتراض).</p>
  </div>
  <aside class="nc rise" style="--d:4"><div class="h">على شركة النيل</div><h3>الفرق على 3 سنوات</h3>
    <div class="m"><span>سيرفر في المقر</span><b id="a">—</b></div><div class="m"><span>السحابة</span><b id="b">—</b></div><div class="m" style="background:rgba(251,188,4,.25)"><span>التوفير</span><b id="c">—</b></div>
    <p style="font-size:14px;opacity:.9">ليست أرخص فقط: <b>لا دفعة مقدمة كبيرة</b> — وهذا هو المتطلب R4.</p></aside>
</div>''', js='''
var u=document.getElementById('u'),ch=document.getElementById('ch');
function k(n){return n>=1e6?(n/1e6).toFixed(2)+'M':Math.round(n/1e3)+'K'}
function draw(){var n=+u.value;document.getElementById('uv').textContent=n;
 var on=[],cl=[],a=500000,b=150000;for(var mth=0;mth<=36;mth++){if(mth>0){a+=23000;b+=n*(mth<=12?7.25:8.95)*50}on.push(a);cl.push(b)}
 var W=760,H=330,L=60,R=20,T=14,B=34,mx=Math.max(on[36],cl[36])*1.08;
 function X(i){return W-R-(i/36)*(W-L-R)}function Y(v){return T+(1-v/mx)*(H-T-B)}
 var g='';for(var t=0;t<=4;t++){var v=mx*t/4;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#E8EAED"/><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" font-size="12" fill="#5F6368" text-anchor="end">'+k(v)+'</text>'}
 [0,12,24,36].forEach(function(i){g+='<text x="'+X(i)+'" y="'+(H-10)+'" font-size="12" fill="#5F6368" text-anchor="middle">'+(i?('شهر '+i):'البداية')+'</text>'});
 function pth(arr){return arr.map(function(v,i){return (i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)}).join(' ')}
 g+='<path d="'+pth(on)+'" fill="none" stroke="#E37400" stroke-width="3"/><path d="'+pth(cl)+'" fill="none" stroke="#1A73E8" stroke-width="3"/>';
 g+='<circle cx="'+X(36)+'" cy="'+Y(on[36])+'" r="5" fill="#E37400"/><circle cx="'+X(36)+'" cy="'+Y(cl[36])+'" r="5" fill="#1A73E8"/>';
 ch.innerHTML=g;document.getElementById('a').textContent=k(on[36])+' ج';document.getElementById('b').textContent=k(cl[36])+' ج';document.getElementById('c').textContent=k(on[36]-cl[36])+' ج';}
u.oninput=draw;draw();
''', notes='ده مثال تقريبي بأرقام افتراضية: السيرفر في المقر محتاج حوالي نص مليون جنيه مقدّم وموظف IT. الكلاود: تنفيذ مع شريك واشتراك شهري. على 3 سنين، مع 20 مستخدم، الفرق كبير — والأهم إن مفيش مقدّم كبير. وأقدر أحرّك عدد المستخدمين قدامكم.')

# =============================================================================== 10 where data / models
S('cloud-where', 'أنواع السحابة ومكان البيانات', 'cloud', hd('cloud', '4 من 4', 'عامة أم خاصة؟ وأين تُخزَّن بياناتنا؟') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow" style="gap:12px">
    <div class="g3">
      <div class="card top rise" style="--d:1;--c:#1A73E8"><h3>سحابة عامة <span class="en small">Public</span></h3><p>سيرفرات المزوّد مشتركة بين عملاء كثيرين مع عزل كل عميل. الأرخص والأسرع.</p><span class="chip ok" style="align-self:flex-start">Odoo Online</span></div>
      <div class="card top rise" style="--d:2;--c:#5F6368"><h3>سحابة خاصة <span class="en small">Private</span></h3><p>سيرفرات مخصصة لشركة واحدة. تحكّم أكتر وتكلفة أعلى.</p><span class="chip na" style="align-self:flex-start">بنوك وشركات كبيرة</span></div>
      <div class="card top rise" style="--d:3;--c:#34A853"><h3>هجينة <span class="en small">Hybrid</span></h3><p>جزء لدينا وجزء على السحابة — مثل كاشير يعمل دون إنترنت ثم يزامن لاحقًا.</p><span class="chip mid" style="align-self:flex-start">نقطة بيع Offline</span></div>
    </div>
    <div class="card rise row" style="--d:4;flex-direction:row;gap:16px;align-items:center">
      <div class="egm">''' + svg('pin') + '''</div>
      <div class="col" style="gap:4px"><h3>مايو 2024: أول منطقة سحابة عامة داخل مصر</h3><p>أطلقت Huawei Cloud منطقة القاهرة، بينما يخزّن أغلب المزوّدين الآخرين (ومنهم استضافة Odoo Online) البيانات في مراكز خارج مصر.</p></div>
    </div>
  </div>
  ''' + nc('اختيار النيل', '<ul><li><b>سحابة عامة</b> (SaaS): لا حاجة إلى سحابة خاصة</li><li>نقاط البيع تستمر إذا انقطع الإنترنت وتزامن لاحقًا</li><li>نسأل المزوّد: في أي دولة تُخزَّن البيانات؟</li></ul>' + m('نوع السحابة', 'Public SaaS')) + '''
</div>''', css='.egm{width:64px;height:64px;border-radius:50%;background:var(--red-l);display:grid;place-items:center;flex:none}.egm svg{width:34px;height:34px;stroke:#D93025;fill:none;stroke-width:1.7}', notes='في كلاود عام وخاص وهجين. النيل مناسب لها العام. ونقطة مهمة: البيانات فين؟ في مايو 2024 Huawei Cloud فتحت منطقة القاهرة، أول كلاود عام داخل مصر. أغلب الباقيين بيخزنوا برّه — لازم نسأل.')

# =============================================================================== 11 cloud cons
S('cloud-cons', 'عيوب السحابة', 'cloud', hd('cloud', 'العيوب', 'للسحابة عيوب أيضًا… ولكل عيب حل') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow">''' + tbl(['العيب', 'خطورته على النيل', 'الحل العملي'], [
  ['الاعتماد على الإنترنت', '<span class="chip no">عالي</span> انقطاع الإنترنت في فرع = توقف البيع', 'نقطة بيع تعمل دون اتصال وتزامن لاحقًا + خط إنترنت احتياطي (4G)'],
  ['أمان الحسابات', '<span class="chip mid">متوسط</span> سرقة كلمة مرور كاشير', 'صلاحيات لكل موظف + تحقق بخطوتين للإدارة'],
  ['الارتباط بالمزوّد', '<span class="chip mid">متوسط</span> إذا زاد السعر ندفع', 'معرفة طريقة تصدير بياناتنا من البداية'],
  ['مكان البيانات', '<span class="chip mid">متوسط</span> قد تكون خارج مصر', 'قراءة سياسة المزوّد والسؤال عنها'],
  ['اشتراك مدى الحياة', '<span class="chip na">منخفض</span> دفع شهري مستمر', 'المقارنة على 3–5 سنوات (الشريحة السابقة)'],
  ['تغيّر الأسعار', '<span class="chip mid">متوسط</span> Odoo غيّرت الأسعار في 2022 و2026', 'ميزانية فيها هامش زيادة']]) + '''</div>
  ''' + nc('الحكم', '<p>العيوب حقيقية، لكن <b>لكلٍّ منها حل منخفض التكلفة</b> مقارنة بمكسب التجميع اللحظي.</p>' + m('أكبر خطر', 'الإنترنت') + m('الحل', 'POS Offline + 4G')) + '''
</div>''', notes='الكلاود مش سحر. أكبر خطر على النيل هو النت في الفروع، والحل نقطة بيع بتكمّل من غير نت وتزامن، وخط احتياطي. والباقي: الأمان، والارتباط بالمزوّد، ومكان البيانات، والأسعار.')

# =============================================================================== 12 ERP simple
S('erp', 'ما نظام ERP؟', 'choice', hd('choice', 'ببساطة', 'قبل الاختيار: ما نظام ERP؟', 'برنامج واحد بقاعدة بيانات واحدة… بدلًا من برنامج لكل قسم') + '''
<div class="row grow" style="gap:16px">
  <div class="board grow eh">
    <svg class="wires" data-pairs="e1>ec[cloud tok],ec>e2[cloud tok],ec>e3[cloud tok],e4>ec[cloud tok],ec>e5[cloud tok],e6>ec[cloud tok]"></svg>
    <div class="fn" id="e1" style="grid-area:a"><span class="em">''' + svg('store') + '''</span><span class="t">المبيعات ونقاط البيع</span></div>
    <div class="fn" id="e2" style="grid-area:b"><span class="em">''' + svg('box') + '''</span><span class="t">المخزون</span></div>
    <div class="fn" id="e3" style="grid-area:c"><span class="em">''' + svg('money') + '''</span><span class="t">الحسابات</span></div>
    <div class="fn" id="e4" style="grid-area:d"><span class="em">''' + svg('factory') + '''</span><span class="t">المشتريات</span></div>
    <div class="fn" id="e5" style="grid-area:e"><span class="em">''' + svg('users') + '''</span><span class="t">الموظفون والمرتبات</span></div>
    <div class="fn" id="e6" style="grid-area:f"><span class="em">''' + svg('doc') + '''</span><span class="t">الفاتورة الإلكترونية</span></div>
    <div class="dc pop" id="ec" style="grid-area:m;--d:1">''' + svg('db') + '''<b>قاعدة بيانات واحدة</b></div>
    <p class="ex">بيع في فرع ← ينقص المخزون ← يُسجَّل القيد في الحسابات ← تُرسَل الفاتورة للضرائب… <b>دون إعادة كتابة الرقم</b></p>
  </div>
  ''' + nc('لماذا تحتاج النيل إلى ERP لا إلى برنامج كاشير؟', '<p>برنامج الكاشير يخدم الفرع، أما ERP فيخدم <b>الشركة كلها</b>: الفرع والمخزن والمورد والحسابات معًا.</p>' + m('البرامج قبل', '4 منفصلة') + m('البرامج بعد', '1'), 'green') + '''
</div>''', css='''
.eh{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr 1fr;grid-template-areas:"a . b" "d m e" "f . c";padding:24px 30px 60px;gap:20px 40px;align-items:center;justify-items:center}
.dc{background:var(--green);color:#fff;border-radius:50%;width:170px;height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;box-shadow:var(--sh2);z-index:2}
.dc svg{width:44px;height:44px;stroke:#fff;fill:none;stroke-width:1.5}.dc b{font-size:17px}
.ex{position:absolute;bottom:14px;inset-inline:24px;background:var(--green-l);color:#137333;border-radius:10px;padding:8px 14px;font-size:15px;z-index:3}
''', notes='ERP كلمة كبيرة لحاجة بسيطة: برنامج واحد بقاعدة بيانات واحدة لكل الأقسام. البيعة في الفرع بتنقص المخزون وتسجل في الحسابات وتطلع الفاتورة الإلكترونية لوحدها.')

# =============================================================================== 13 compare options (interactive weights)
S('compare', 'المقارنة: Odoo أم ERPNext أم Oracle أم SAP', 'choice', hd('choice', 'المقارنة', 'قارنت النيل بين 4 أنظمة سحابية وفق 5 معايير', 'الدرجات من 5 — تقييم الباحث بناءً على الأسعار المعلنة والتوثيق ودعم السوق المصري') + '''
<div class="row grow" style="gap:16px">
  <div class="card" style="width:330px;flex:none;gap:10px" id="ws">
    <h3>أوزان المعايير</h3>
  </div>
  <div class="col grow" style="gap:10px">
    <div class="col" id="rank" style="gap:8px"></div>
    ''' + tbl(['', 'Odoo', 'ERPNext', 'Oracle NetSuite', 'SAP Business One'], [
      ['السعر المعلن', 'معلن — Standard في مصر 7.25$', 'مجاني + استضافة', 'غير معلن', 'غير معلن'],
      ['فاتورة مصر ETA', '<span class="chip ok">أصلية من 15.0</span>', '<span class="chip mid">تطبيق خارجي</span>', '<span class="chip mid">عن طريق شريك</span>', '<span class="chip na">لم نجد دليلًا</span>'],
      ['الانتشار عربيًا', 'واسع + شركاء في مصر', 'محدود', 'متوسط', 'متوسط']], 'tbl') + '''
  </div>
</div>''', css='''
.w{display:grid;grid-template-columns:1fr 40px;gap:2px 8px;align-items:center;font-size:15px}
.w input{grid-column:1/3;accent-color:#1E8E3E}
.w b{color:var(--green);text-align:left}
.rk{display:grid;grid-template-columns:150px 1fr 54px;gap:12px;align-items:center;background:#fff;border-radius:10px;box-shadow:var(--sh1);padding:8px 14px;transition:transform .4s}
.rk b{font-size:17px;direction:ltr;text-align:right}.rk .bar{height:14px}.rk span{font-size:18px;text-align:left;direction:ltr}
.rk.first{box-shadow:0 0 0 2px var(--green),var(--sh1)}
.tbl td,.tbl th{font-size:13px;padding:6px 10px}
''', js='''
var C=[['السعر',5],['شمول التطبيقات',4],['فاتورة مصر ETA',5],['الانتشار والشركاء في مصر',4],['سهولة البدء',3]];
var S={'Odoo':[5,4,5,5,4],'ERPNext':[5,4,3,2,3],'Oracle NetSuite':[2,5,3,3,3],'SAP Business One':[2,4,2,3,2]};
var CL={'Odoo':'#714B67','ERPNext':'#1A73E8','Oracle NetSuite':'#C74634','SAP Business One':'#0F6AB4'};
var ws=document.getElementById('ws');
C.forEach(function(c,i){var d=document.createElement('label');d.className='w';d.innerHTML='<span>'+c[0]+'</span><b>'+c[1]+'</b><input type="range" min="0" max="5" value="'+c[1]+'">';
 d.querySelector('input').oninput=function(e){C[i][1]=+e.target.value;d.querySelector('b').textContent=e.target.value;rank()};ws.appendChild(d)});
function rank(){var tw=C.reduce(function(a,c){return a+c[1]},0)||1;
 var r=Object.keys(S).map(function(k){return [k,S[k].reduce(function(a,v,i){return a+v*C[i][1]},0)/tw]}).sort(function(a,b){return b[1]-a[1]});
 document.getElementById('rank').innerHTML=r.map(function(x,i){return '<div class="rk'+(i?'':' first')+'"><b>'+x[0]+'</b><div class="bar"><i style="width:'+(x[1]/5*100)+'%;background:'+CL[x[0]]+'"></i></div><span>'+x[1].toFixed(1)+'</span></div>'}).join('');}
rank();
''', notes='النيل قارنت 4 أنظمة: Odoo وERPNext وOracle NetSuite وSAP Business One. بالأوزان دي Odoo بيكسب بسبب السعر المعلن وفاتورة مصر الأصلية والانتشار. لو حطيت وزن كبير على شمول التطبيقات بس، NetSuite بيقرّب. الدرجات تقييمي الشخصي.')

# =============================================================================== 14 pricing + why Odoo
S('pricing', 'لماذا Odoo؟', 'choice', hd('choice', 'القرار', 'وقع الاختيار على Odoo: السعر والإمكانيات والانتشار') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow" style="gap:12px">
    <div class="g3">
      <div class="card top rise" style="--d:1;--c:#9AA0A6"><span class="small">قبل 2022</span><h3>لكل مستخدم × لكل تطبيق</h3><p>كل تطبيق يرفع قيمة الفاتورة</p></div>
      <div class="card top rise" style="--d:2;--c:#714B67"><span class="small">من 2022</span><h3>كل التطبيقات بسعر واحد</h3><p>Standard وCustom + خطة <span class="en">One App Free</span></p></div>
      <div class="card top rise" style="--d:3;--c:#1E8E3E"><span class="small">سبتمبر 2026 — Odoo 20</span><h3>Light User</h3><p>ترخيص أرخص للكاشير وباركود المخزن • زيادة Custom بنحو 20%</p></div>
    </div>
    <div class="card rise" style="--d:4;gap:12px">
      <div class="row" style="justify-content:space-between;align-items:center"><h3>الحساب</h3>
        <div class="seg" id="pp"><button class="on" data-p="7.25">7.25$ أول سنة</button><button data-p="8.95">8.95$ بعدها</button></div></div>
      <label class="row" style="gap:12px;align-items:center;font-size:16px">المستخدمين <b id="uv" class="num" style="color:var(--green);font-size:22px">20</b><input id="u" type="range" min="5" max="60" value="20" style="flex:1;accent-color:#1E8E3E"></label>
      <div class="g3"><div class="kpi"><span>في الشهر</span><b id="mo">145 $</b></div><div class="kpi"><span>في السنة</span><b id="yr">1,740 $</b></div><div class="kpi"><span>لكل فرع في الشهر</span><b id="br">29 $</b></div></div>
    </div>
  </div>
  ''' + nc('لماذا Odoo تحديدًا؟', '<ul><li><b>السعر:</b> معلن ومنخفض في مصر</li><li><b>الإمكانيات:</b> مبيعات + POS + مخزون + مشتريات + حسابات في اشتراك واحد</li><li><b>الانتشار:</b> الأشهر عربيًا، ويسهل إيجاد شريك ومبرمج</li><li><b>مفتوح المصدر:</b> Community مجانية للتجربة والتعلم</li></ul>', 'green') + '''
</div>''', js='''
var u=document.getElementById('u'),pr=7.25;function f(n){return Math.round(n).toLocaleString('en-US')}
function c(){var n=+u.value,m=n*pr;document.getElementById('uv').textContent=n;document.getElementById('mo').textContent=f(m)+' $';document.getElementById('yr').textContent=f(m*12)+' $';document.getElementById('br').textContent=f(m/5)+' $'}
u.oninput=c;document.querySelectorAll('#pp button').forEach(function(b){b.onclick=function(){pr=+b.dataset.p;document.querySelectorAll('#pp button').forEach(function(x){x.classList.toggle('on',x===b)});c()}});c();
''', notes='Odoo غيّرت التسعير في 2022: كل التطبيقات بسعر واحد. وفي 2026 مع Odoo 20 نزّلت Light User. الحسبة: 20 مستخدم × 7.25 دولار = 145 دولار في الشهر، و1,740 في السنة أول سنة. الأسعار لازم تتراجع من صفحة Odoo قبل أي قرار.')

# =============================================================================== 15 Odoo local SCM stepper
STEPS = [
 ('إعادة طلب تلقائي', 'المخزون', 'قاعدة Min/Max: عندما يقل قميص M عن 40 قطعة يقترح Odoo طلب شراء', 'المشتريات', 'أمين المخزن يعدّ ويتصل بالمصنع', 'تلقائي', 'Replenishment / Reordering Rule'),
 ('أمر شراء للمصنع', 'المشتريات', 'أمر شراء بالجنيه لمصنع المحلة، بالأسعار المتفق عليها', 'مدير المشتريات', 'ورقة + هاتف', '5 دقائق', 'Purchase Order'),
 ('استلام بالباركود', 'المخزون', 'إيصال استلام في مخزن العبور: يُعدّ بالباركود ويظهر أي فرق فورًا', 'أمين المخزن', 'عدّ يدوي ودفتر', '15 دقيقة', 'Receipt'),
 ('فاتورة المورد', 'الحسابات', 'مطابقة فاتورة المصنع مع أمر الشراء والاستلام (3-way match)', 'المحاسب', 'مراجعة ورقية', 'دقائق', 'Vendor Bill'),
 ('السداد', 'الحسابات', 'جدول سداد ومستحقات كل مورد', 'المحاسب', 'دفتر شيكات', 'متابعة لحظية', 'Payment'),
 ('تحويل للفروع', 'المخزون', 'تحويل داخلي من المخزن إلى فرع الإسكندرية، ويرى الفرع الشحنة قادمة', 'أمين المخزن', 'هاتف ومندوب', '20 دقيقة', 'Internal Transfer'),
 ('بيع من نقطة البيع', 'POS', 'ينقص البيع رصيد الفرع لحظيًا، ويستمر حتى إن انقطع الإنترنت', 'الكاشير', 'برنامج منفصل', 'لحظي', 'POS Order'),
 ('فاتورة/إيصال إلكتروني', 'الحسابات', 'تُرسَل إلى مصلحة الضرائب (ETA) عبر موديول مصر الرسمي', 'تلقائي', 'برنامج آخر أو يدويًا', 'تلقائي', 'ETA e-Invoice / e-Receipt'),
 ('داشبورد المالك', 'التقارير', 'المبيعات والمخزون والمستحقات لحظة بلحظة', 'المالك', 'تقرير في اليوم التالي', 'لحظي', 'Dashboard')]
step_html = ''.join(f'<button class="sp" data-i="{i}"><span class="num">{i+1}</span>{s[0]}</button>' for i, s in enumerate(STEPS))
S('local-scm', 'Odoo في سلسلة الإمداد المحلية', 'after', hd('after', 'سلسلة الإمداد المحلية', 'ماذا يفعل Odoo تحديدًا في سلسلة إمداد النيل؟', 'من المصنع حتى العميل في 9 خطوات') + '''
<div class="spw rise" style="--d:1">''' + step_html + '''</div>
<div class="row grow" style="gap:16px">
  <div class="card grow" style="gap:12px;padding:20px 24px">
    <div class="row" style="justify-content:space-between;align-items:center"><h2 id="t"></h2><span class="chip f" id="app"></span></div>
    <p id="d" style="font-size:19px;color:var(--g9)"></p>
    <div class="g3">
      <div class="kpi"><span>المسؤول</span><b id="who" style="font-size:20px;text-align:right;direction:rtl"></b></div>
      <div class="kpi" style="background:var(--yellow-l)"><span>قبل (الفلاشة / الدونجل)</span><b id="bf" style="font-size:20px;text-align:right;direction:rtl"></b></div>
      <div class="kpi" style="background:var(--violet-l)"><span>بعد (Odoo)</span><b id="af" style="font-size:20px;text-align:right;direction:rtl;color:var(--violet)"></b></div>
    </div>
    <div class="row" style="gap:10px;align-items:center;margin-top:auto;background:var(--g0);border-radius:10px;padding:10px 14px"><span class="small">المستند في Odoo:</span><code id="doc" style="direction:ltr;font-size:16px;color:var(--violet)"></code></div>
    <div class="row" id="prog" style="gap:4px"></div>
  </div>
  ''' + nc('كل شيء محلي = Odoo يغطيه', '<p>كل هذه الخطوات <b>أصلية في Odoo</b>: مشتريات + مخزون + حسابات + POS + فاتورة مصر.</p>' + m('تطبيقات مستخدمة', '5') + m('تطبيقات خارجية', '0'), 'violet') + '''
</div>''', css='''
.spw{display:flex;gap:6px}
.sp{all:unset;cursor:pointer;flex:1;background:#fff;border-radius:10px;box-shadow:var(--sh1);padding:8px 8px;font-size:13px;line-height:1.35;text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;transition:all .2s;position:relative}
.sp span{width:24px;height:24px;border-radius:50%;background:var(--violet-l);color:var(--violet);display:grid;place-items:center;font-size:13px}
.sp.on{background:var(--violet);color:#fff}.sp.on span{background:#fff}
.sp.done span{background:var(--violet);color:#fff}
''', js='var S=' + json.dumps(STEPS, ensure_ascii=False) + ''';
var cur=0,t;
function go(i){cur=i;var s=S[i];document.querySelectorAll('.sp').forEach(function(b,j){b.classList.toggle('on',j===i);b.classList.toggle('done',j<i)});
 document.getElementById('t').textContent=(i+1)+'. '+s[0];document.getElementById('app').textContent=s[1];document.getElementById('d').textContent=s[2];
 document.getElementById('who').textContent=s[3];document.getElementById('bf').textContent=s[4];document.getElementById('af').textContent=s[5];document.getElementById('doc').textContent=s[6];
 document.getElementById('prog').innerHTML=S.map(function(x,j){return '<i style="flex:1;height:6px;border-radius:3px;background:'+(j<=i?'#9334E6':'#E8EAED')+'"></i>'}).join('');}
document.querySelectorAll('.sp').forEach(function(b,j){b.onclick=function(){clearInterval(t);go(j)}});
document.addEventListener('slide:enter',function(){clearInterval(t);go(0);t=setInterval(function(){if(cur<8)go(cur+1);else clearInterval(t)},2600)});
document.addEventListener('slide:leave',function(){clearInterval(t)});go(0);
''', notes='ده بالظبط اللي Odoo بيعمله لنا محليًا: من إعادة الطلب التلقائي، لأمر الشراء للمصنع، للاستلام بالباركود، لفاتورة المورد ومطابقتها، للتحويل للفروع، للبيع، للفاتورة الإلكترونية، لحد داشبورد المالك. وكل ده أصلي في Odoo — صفر تطبيقات خارجية.')

# =============================================================================== 16 code
S('code', 'الحركة داخل النظام', 'after', hd('after', 'كمبرمج', 'كيف يبدو هذا التحويل داخل Odoo؟', 'كل حركة بضاعة سجلٌّ واحد يمر بعدة حالات، وتراه الفروع كلها في اللحظة نفسها') + '''
<div class="row grow" style="gap:20px;align-items:center">
<div class="code" style="flex:1.3;font-size:15px">{
  <span class="cp">"model"</span>: <span class="cs">"stock.picking"</span>,
  <span class="cp">"type"</span>: <span class="cs">"Internal Transfer"</span>,
  <span class="cp">"from"</span>: <span class="cs">"Obour WH/Stock"</span>,
  <span class="cp">"to"</span>: <span class="cs">"Alexandria/Stock"</span>,
  <span class="cp">"product"</span>: <span class="cs">"Linen shirt / M / Blue"</span>,
  <span class="cp">"qty"</span>: <span class="cn">24</span>,
  <span class="cp">"state"</span>: <span class="cs" id="stv">"done"</span>
}</div>
<div class="col" style="flex:1;gap:10px">
  <div class="spx" data-s="draft"><i></i><b>draft</b><span>مسودة — قيد الإنشاء</span></div>
  <div class="spx" data-s="confirmed"><i></i><b>confirmed</b><span>مؤكدة — بانتظار البضاعة</span></div>
  <div class="spx" data-s="assigned"><i></i><b>assigned</b><span>حُجزت البضاعة في المخزن</span></div>
  <div class="spx on" data-s="done"><i></i><b>done</b><span>تمّت — زاد رصيد الفرع فورًا</span></div>
</div></div>''', css='''
.spx{display:grid;grid-template-columns:18px 120px 1fr;align-items:center;gap:12px;padding:12px 16px;border-radius:12px;background:#fff;box-shadow:var(--sh1);font-size:16px;cursor:pointer;transition:all .3s}
.spx i{width:12px;height:12px;border-radius:50%;background:var(--g3)}
.spx b{direction:ltr;text-align:right;font-family:var(--mono);font-size:16px;font-weight:400}.spx span{color:var(--g7)}
.spx.on{background:var(--violet-l);box-shadow:0 0 0 2px var(--violet)}.spx.on i{background:var(--violet)}
''', js='''
var o=['draft','confirmed','assigned','done'],k=3,t;
function show(i){k=i;document.getElementById('stv').textContent='"'+o[i]+'"';document.querySelectorAll('.spx').forEach(function(e,j){e.classList.toggle('on',j===i)})}
document.addEventListener('slide:enter',function(){clearInterval(t);show(0);t=setInterval(function(){show((k+1)%4)},1500)});
document.addEventListener('slide:leave',function(){clearInterval(t);show(3)});
document.querySelectorAll('.spx').forEach(function(e,j){e.onclick=function(){clearInterval(t);show(j)}});
''', notes='كمبرمج، ده شكل التحويل جوه Odoo — مبسّط. الحالة بتمشي من مسودة لمؤكدة لمحجوزة لتمت. أول ما يبقى done، رصيد فرع إسكندرية بيتحدث عند الكل.')

# =============================================================================== 17 AFTER dashboard (before vs after)
S('after', 'بعد السحابة — داشبورد', 'after', '''
<header class="row" style="justify-content:space-between;align-items:flex-end">
  <div class="col" style="gap:4px"><div class="crumb"><span class="pill">بعد: Odoo في النيل</span><i>›</i><span>داشبورد تفاعلي</span></div><h1>قبل وبعد: الشركة نفسها… باتصال واحد</h1></div>
  <div class="seg"><button data-s="2">قبل: الفلاشة والدونجل</button><button data-s="4" class="on">بعد: Odoo على السحابة</button></div>
</header>
<div class="row grow" style="gap:16px">
  ''' + before_board('y', cloud=True) + '''
  <aside class="col card" style="width:350px;flex:none;gap:9px">
    <h3 id="stt">بعد: Odoo على السحابة</h3>
    <div class="col" id="mets" style="gap:8px"></div>
    <div class="info" id="info"></div>
  </aside>
</div>''' + ASSUME, css=BOARD_CSS + '''
.cmp{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center}
.cmp span{font-size:14px;color:var(--g7)}.cmp b{font-size:17px;font-weight:500}
.cmp .two{grid-column:1/3;display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cmp .two div{font-size:12px;color:var(--g7)}
''', js=STAGES_JS + '''
var M=[['تجميع مبيعات كل الفروع','يوم','لحظي',100,2],['تجميع الأموال','يوم','لحظي',100,2],['تقفيل حسابات الشهر','5 أيام','يوم واحد',100,20],['طلب تحويل بضاعة لفرع','6 ساعات','20 دقيقة',100,6],
 ['إدخال يدوي / أسبوع','25 ساعة','5 ساعات',100,20],['مقاسات غير متوفرة للعميل','12%','4%',100,33],['بيانات تضيع عند تعطل جهاز','أيام','صفر — نسخة على السحابة',100,2],['مطابقة الجرد','93%','99%',93,99]];
function stage(s){board.dataset.st=s;btns.forEach(function(b){b.classList.toggle('on',+b.dataset.s===s)});fmtBadges(s);
 document.querySelector('.hqn').textContent=s==4?'Odoo على السحابة':'الإدارة والحسابات';document.querySelector('.fb .hqs').textContent=s==4?'قاعدة بيانات واحدة':'ملفات من الفلاشة';
 document.getElementById('stt').textContent=s==4?'بعد: Odoo على السحابة':'قبل: الفلاشة والدونجل';
 document.getElementById('mets').innerHTML=M.map(function(r){var v=s==4?r[4]:r[3];return '<div class="cmp"><span>'+r[0]+'</span><b style="color:'+(s==4?'#9334E6':'#E37400')+'">'+(s==4?r[2]:r[1])+'</b><div class="bar" style="grid-column:1/3"><i style="width:'+v+'%;background:'+(s==4?'#9334E6':'#E37400')+'"></i></div></div>'}).join('');}
btns.forEach(function(b){b.onclick=function(){stage(+b.dataset.s)}});
stage(4);
document.addEventListener('slide:enter',function(){stage(2);setTimeout(function(){stage(4)},1800)});
''', notes='ده داشبورد «بعد». بيبدأ بحالة الفلاشة، وبعد ثانيتين بيتحول لـ Odoo على الكلاود — شوفوا الخطوط البرتقالي اتحولت لخطوط زرقا لحظية، والمصانع كمان بقت متوصلة بالفواتير، والمالك على الموبايل. التجميع من يوم للحظي، وتقفيل الشهر من 5 أيام ليوم، والتحويل من 6 ساعات لـ 20 دقيقة.')

# =============================================================================== 18 OWNER dashboard
S('dashboard', 'داشبورد صاحب الشركة', 'after', '''
<header class="row" style="justify-content:space-between;align-items:center">
  <div class="col" style="gap:2px"><div class="crumb"><span class="pill">بعد: Odoo في النيل</span><i>›</i><span>داشبورد المالك</span><span class="live"><i></i>مباشر</span></div><h1 style="font-size:28px">داشبورد صاحب شركة النيل — اليوم</h1></div>
  <div class="seg" id="bf"><button class="on" data-b="all">كل الفروع</button><button data-b="0">القاهرة</button><button data-b="1">الجيزة</button><button data-b="2">الإسكندرية</button><button data-b="3">المنصورة</button><button data-b="4">أسيوط</button></div>
</header>
<div class="g6" style="gap:10px">
  <div class="kpi"><span>مبيعات اليوم</span><b id="k1" class="num">—</b><small id="k1s">جنيه</small></div>
  <div class="kpi"><span>قيمة المخزون</span><b id="k2" class="num">—</b><small>بسعر التكلفة</small></div>
  <div class="kpi"><span>مستحقات للموردين</span><b id="k3" class="num">1.92M</b><small>14 مصنع</small></div>
  <div class="kpi"><span>الموظفون</span><b id="k4" class="num">—</b><small id="k4s">فروع + مخزن + إدارة</small></div>
  <div class="kpi"><span>المرتبات الشهرية</span><b id="k5" class="num">—</b><small>جنيه</small></div>
  <div class="kpi"><span>هامش الربح</span><b class="num">38%</b><small>آخر 30 يوم</small></div>
</div>
<div class="dg grow">
  <div class="card"><h3 style="font-size:15px">مبيعات اليوم حسب الفرع</h3><svg id="cb" viewBox="0 0 400 190" style="flex:1"></svg></div>
  <div class="card"><h3 style="font-size:15px">المبيعات الشهرية 2026 (ألف جنيه)</h3><svg id="cl" viewBox="0 0 400 190" style="flex:1"></svg></div>
  <div class="card"><h3 style="font-size:15px">المخزون حسب القسم</h3><div class="row" style="align-items:center;gap:10px;flex:1"><svg id="cd" viewBox="0 0 120 120" style="width:120px"></svg><div class="col" id="cdl" style="gap:4px;font-size:13px"></div></div></div>
  <div class="card"><h3 style="font-size:15px">مستحقات الموردين حسب العمر</h3><div class="col" style="gap:9px;margin-top:6px">
    <div class="ag2"><span>0–30 يوم</span><div class="bar"><i style="width:57%;background:#1E8E3E"></i></div><b class="num">1.10M</b></div>
    <div class="ag2"><span>31–60 يوم</span><div class="bar"><i style="width:27%;background:#F9AB00"></i></div><b class="num">520K</b></div>
    <div class="ag2"><span>61–90 يوم</span><div class="bar"><i style="width:15%;background:#D93025"></i></div><b class="num">295K</b></div></div></div>
  <div class="card" style="grid-column:span 2;padding:8px 14px"><h3 style="font-size:15px">تنبيهات المخزون</h3><div class="col" id="al" style="gap:6px"></div></div>
</div>
<div class="toast" id="toast"></div>''', css='''
.s{padding:26px 44px 40px;gap:10px}
.live{display:inline-flex;align-items:center;gap:5px;color:#D93025;font-size:12px;margin-inline-start:8px}.live i{width:8px;height:8px;border-radius:50%;background:#D93025}
html.is-active .live i{animation:blink 1.2s infinite}@keyframes blink{50%{opacity:.2}}
.seg button{padding:5px 11px;font-size:13px}
.kpi b{font-size:22px}.kpi{padding:8px 14px}
.dg{display:grid;grid-template-columns:1.2fr 1.2fr 1fr;grid-template-rows:1fr auto;gap:10px}
.dg .card{padding:10px 14px;gap:4px}
.ag2{display:grid;grid-template-columns:70px 1fr 54px;gap:8px;align-items:center;font-size:13px}.ag2 b{font-size:14px;font-weight:500;text-align:left}
.alr{display:grid;grid-template-columns:1fr 190px 100px 80px;gap:10px;align-items:center;font-size:13px;background:var(--g0);border-radius:8px;padding:3px 10px;white-space:nowrap}
.alr button{all:unset;cursor:pointer;background:var(--violet);color:#fff;border-radius:14px;padding:2px 12px;font-size:13px;text-align:center}
.alr.ok button{background:var(--green)}
.toast{position:absolute;top:84px;left:44px;background:#202124;color:#fff;border-radius:8px;padding:8px 14px;font-size:14px;opacity:0;transition:opacity .3s;z-index:9;box-shadow:var(--sh2)}
.toast.on{opacity:1}
''', js='''
var BR=['القاهرة','الجيزة','الإسكندرية','المنصورة','أسيوط'],SH=[.28,.22,.2,.16,.14],EMP=[6,5,5,4,4],PAY=[62e3,50e3,50e3,40e3,38e3];
var today=[23600,18400,16900,13300,12150],sel='all',CL=['#1A73E8','#EA4335','#FBBC04','#34A853','#9334E6'];
var MON=[2100,1900,3400,2300,3000,2500,2600,2200,3100,2300,2700,2900],ML=['ي','ف','م','أ','م','ي','ي','أ','س','أ','ن','د'];
var CAT=[['حريمي',38,'#9334E6'],['رجالي',34,'#1A73E8'],['أطفال',20,'#FBBC04'],['إكسسوار',8,'#34A853']];
var AL=[['قميص كتان M أزرق',2,3,42],['جينز رجالي 32',4,2,60],['زي مدرسي 10 سنوات',3,5,35]];
function k(n){return n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e4?Math.round(n/1e3)+'K':Math.round(n).toLocaleString('en-US')}
function kpis(){var i=sel==='all'?-1:+sel,s=i<0?today.reduce(function(a,b){return a+b}):today[i];
 document.getElementById('k1').textContent=k(s);document.getElementById('k2').textContent=k(i<0?6.84e6:6.84e6*.55*SH[i]+ (i<0?0:0));
 document.getElementById('k4').textContent=i<0?'38':EMP[i];document.getElementById('k4s').textContent=i<0?'25 بالفروع + 5 بالمخزن + 8 بالإدارة':'في الفرع';
 document.getElementById('k5').textContent=k(i<0?418e3:PAY[i]);bars();}
function bars(){var mx=Math.max.apply(null,today)*1.15,g='',w=56,gap=22,x0=400-20;
 today.forEach(function(v,i){var h=v/mx*140,x=x0-(i+1)*w-i*gap+gap,on=sel==='all'||+sel===i;
  g+='<rect x="'+x+'" y="'+(160-h)+'" width="'+w+'" height="'+h+'" rx="5" fill="'+CL[i]+'" opacity="'+(on?1:.25)+'"/>'+
  '<text x="'+(x+w/2)+'" y="'+(154-h)+'" font-size="11" text-anchor="middle" fill="#202124">'+k(v)+'</text><text x="'+(x+w/2)+'" y="180" font-size="12" text-anchor="middle" fill="#5F6368">'+BR[i]+'</text>'});
 document.getElementById('cb').innerHTML='<line x1="10" x2="390" y1="160" y2="160" stroke="#DADCE0"/>'+g;}
function line(){var mx=3600,g='',pts=MON.map(function(v,i){return [380-i*32,165-v/mx*145]});
 g+='<path d="M'+pts.map(function(p){return p.join(' ')}).join(' L')+' L'+pts[11][0]+' 165 L380 165Z" fill="#E8F0FE"/>';
 g+='<path d="M'+pts.map(function(p){return p.join(' ')}).join(' L')+'" fill="none" stroke="#1A73E8" stroke-width="2.5"/>';
 pts.forEach(function(p,i){g+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="#1A73E8"/><text x="'+p[0]+'" y="183" font-size="11" text-anchor="middle" fill="#5F6368">'+ML[i]+'</text>'});
 g+='<text x="'+pts[2][0]+'" y="'+(pts[2][1]-8)+'" font-size="11" text-anchor="middle" fill="#D93025">عيد الفطر</text><text x="'+pts[8][0]+'" y="'+(pts[8][1]-8)+'" font-size="11" text-anchor="middle" fill="#D93025">المدارس</text>';
 document.getElementById('cl').innerHTML=g;}
function donut(){var a=0,g='';CAT.forEach(function(c){var a2=a+c[1]/100*Math.PI*2,r=48,cx=60,cy=60,l=c[1]>50?1:0;
 g+='<path d="M'+(cx+r*Math.sin(a))+' '+(cy-r*Math.cos(a))+' A'+r+' '+r+' 0 '+l+' 1 '+(cx+r*Math.sin(a2))+' '+(cy-r*Math.cos(a2))+'" fill="none" stroke="'+c[2]+'" stroke-width="20"/>';a=a2});
 document.getElementById('cd').innerHTML=g+'<text x="60" y="64" font-size="13" text-anchor="middle" fill="#202124">6.84M</text>';
 document.getElementById('cdl').innerHTML=CAT.map(function(c){return '<span><i class="dot" style="background:'+c[2]+'"></i> '+c[0]+' '+c[1]+'%</span>'}).join('');}
function alerts(){document.getElementById('al').innerHTML=AL.map(function(a,i){return '<div class="alr" id="a'+i+'"><span>'+a[0]+'</span><span>فرع '+BR[a[1]]+' — المتبقي <b class="num">'+a[2]+'</b></span><span class="small">المخزن: '+a[3]+'</span><button data-i="'+i+'">تحويل</button></div>'}).join('');
 document.querySelectorAll('.alr button').forEach(function(b){b.onclick=function(){var r=b.parentNode;r.classList.add('ok');b.textContent='تم ✓';toast('طلب تحويل '+AL[b.dataset.i][0]+' لفرع '+BR[AL[b.dataset.i][1]])}})}
var tt;function toast(m){var t=document.getElementById('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2200)}
document.querySelectorAll('#bf button').forEach(function(b){b.onclick=function(){sel=b.dataset.b;document.querySelectorAll('#bf button').forEach(function(x){x.classList.toggle('on',x===b)});kpis()}});
var tk;document.addEventListener('slide:enter',function(){clearInterval(tk);tk=setInterval(function(){var i=Math.floor(Math.random()*5),v=[350,480,650,820,1200][Math.floor(Math.random()*5)];today[i]+=v;kpis();toast('عملية بيع جديدة • فرع '+BR[i]+' • '+v+' جنيه')},2600)});
document.addEventListener('slide:leave',function(){clearInterval(tk)});
kpis();line();donut();alerts();
''', notes='ده داشبورد صاحب الشركة — اللي كان بيستناه تاني يوم. المبيعات بتتحدث لحظيًا مع كل بيعة. قيمة المخزون، والفلوس اللي علينا للموردين، وعدد الموظفين ومرتباتهم، وهامش الربح. أقدر أفلتر بالفرع. وتحت: تنبيهات المخزون — لما مقاس يقرب يخلص في فرع، أضغط «حوّل» وطلب التحويل يتعمل. كل الأرقام افتراضية للتوضيح.')

# =============================================================================== 19 Odoo cons for Al Nile
S('odoo-cons', 'عيوب Odoo على النيل', 'global', hd('global', 'نظرة نقدية', 'Odoo ليس كاملًا: عيوبه بالنسبة لشركة النيل', 'من تقييمات مستخدمين حقيقيين — والسؤال الأهم: أين تكمن المشكلة؟') + '''
<div class="row grow" style="gap:16px">
  <div class="col grow" style="gap:10px">''' + tbl(['الشكوى', 'مثال من المصدر', 'المصدر', 'مصدر المشكلة'], [
  ['التنفيذ أغلى من الاشتراك', 'السعر منخفض، لكن التشغيل احتاج إلى تخصيص وتطبيقات ودعم', 'G2', '<span class="chip mid">التنفيذ</span>'],
  ['الترقية صعبة بعد التخصيص', 'أصبحت الصيانة والترقية أصعب وأغلى', 'Capterra • 11 مايو 2026', '<span class="chip mid">التخصيص الزائد</span>'],
  ['رسوم ترقية', 'رسوم 224.40 يورو بسبب إصدار قديم', 'Trustpilot', '<span class="chip no">Odoo</span>'],
  ['الاعتماد على الشريك', 'أُنشئت قاعدة البيانات باسم الشريك', 'Capterra', '<span class="chip ext">الشريك</span>'],
  ['تغيّر الأسعار', 'زادت Custom بنحو 20% مع Odoo 20', 'سبتمبر 2026', '<span class="chip no">Odoo</span>'],
  ['حدود الاستضافة', 'Online: قد تُنقل قاعدة البيانات الأكبر من 100 جيجا • Odoo.sh: حدود للذاكرة', 'توثيق ومنتدى Odoo', '<span class="chip na">المنصة</span>']], 'tbl') + '''
    <div class="row" style="gap:14px;align-items:center">
      <div class="hb grow"><span>Capterra إيجابي</span><div class="bar"><i style="width:83%;background:#1E8E3E"></i></div><b class="num">83%</b></div>
      <div class="hb grow"><span>Capterra سلبي</span><div class="bar"><i style="width:9%;background:#D93025"></i></div><b class="num">9%</b></div>
      <div class="hb grow"><span>Trustpilot</span><div class="bar"><i style="width:62%;background:#F9AB00"></i></div><b class="num">3.1/5</b></div>
    </div>
  </div>
  ''' + nc('كيف تتجنبها النيل', '<ul><li>العمل <b>بالإعدادات القياسية</b> وتقليل التخصيص</li><li>قاعدة البيانات <b>باسم الشركة</b> لا الشريك</li><li>ميزانية فيها <b>هامش</b> لتغيّر الأسعار</li><li>خطة Standard تكفي — لا حاجة إلى Custom حاليًا</li></ul>', 'red') + '''
</div>''', css='.hb{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;font-size:13px;background:#fff;border-radius:10px;box-shadow:var(--sh1);padding:8px 12px}.hb b{font-size:15px;font-weight:500}', notes='Odoo ليه عيوب حقيقية، ودي شكاوى بمصادرها. بس لاحظوا العمود الأخير: كتير منها في التنفيذ والتخصيص مش في البرنامج. وعلى Capterra 83% إيجابي و9% سلبي. النيل تتجنبها بإنها تشتغل قياسي، وقاعدة البيانات باسمها، وهامش في الميزانية.')

# =============================================================================== 20 community
S('community', 'المجتمع', 'global', hd('global', 'المجتمع', 'كيف يستفيد Odoo من مجتمع المطورين؟') + '''
<div class="board rise" style="--d:1;height:120px;display:flex;align-items:center;justify-content:space-around;padding:0 24px">
  <svg class="wires" data-pairs="m1>m2[cloud tok],m2>m3[cloud tok],m3>m4[cloud tok]"></svg>
  <div class="fn" id="m1"><span class="t">Community مجاني<small>يجرّب ويتعلم أي شخص</small></span></div>
  <div class="fn" id="m2"><span class="t">OCA + مطورين (من 2013)<small>يبنون موديولات مفتوحة</small></span></div>
  <div class="fn" id="m3"><span class="t">متجر Odoo Apps<small>الميزة تنتشر</small></span></div>
  <div class="fn" id="m4" style="border-color:#714B67"><span class="t">Odoo الرسمي<small>الميزة تظهر بعد سنين</small></span></div>
</div>
<div class="row grow" style="gap:16px">
  <div class="col grow">''' + tbl(['الميزة', 'في OCA من', 'في Odoo الرسمي'], [
   ['أكثر من رقم تعريف للعميل', '<span class="en">8.0 (2014)</span>', '<span class="en">Odoo 20 (2026)</span>'],
   ['ترقيم سطور أمر البيع', '<span class="en">9.0 (2015)</span>', '<span class="en">Odoo 20 (2026)</span>'],
   ['قوائم بريدية ديناميكية', '<span class="en">10.0 (2016)</span>', '<span class="en">Odoo 20 (2026)</span>'],
   ['بحث متقدم', '<span class="en">web_advanced_search</span>', '<span class="en">Odoo 17 (2023)</span>']]) + '''</div>
  ''' + nc('كمبرمج: رأيي', '<p>النمط واضح: المجتمع يجرّب أولًا، ثم يدمج Odoo الميزة لاحقًا. <b>لكن لا دليل على نقل الكود.</b></p><p style="font-size:14px;opacity:.9">ومثال معاكس: كُتب موديول العمولات من الصفر في Odoo، فغيّرت OCA اسم موديولها.</p><p style="font-size:14px;opacity:.9">بالنسبة للنيل: يسهل إيجاد مبرمج مصري يعرف Odoo.</p>', 'violet', 'رأي') + '''
</div>''', notes='المجتمع: Community مجاني، الناس بتتعلم، OCA بتبني موديولات من 2013، وبعد سنين الميزة بتظهر في Odoo الرسمي. أمثلة في الجدول. بس لازم أكون أمين: مفيش دليل على نقل الكود.')

# =============================================================================== 21 going global
S('global', 'إذا قررت النيل الاستيراد', 'global', hd('global', 'عند التوسع', 'إذا قررت النيل الاستيراد من الصين… هل يكفي Odoo؟', 'تطول السلسلة: مورد خارجي ← شحن ← جمارك ← مخزن ← فروع') + '''
<div class="board gb2" style="height:250px">
  <svg class="wires" data-pairs="g1>g2[cloud tok],g2>g3[usb tok],g3>g4[usb tok],g4>g5[cloud tok],g5>g6[cloud tok]"></svg>
  <div class="gn" id="g1"><span class="em">''' + svg('globe') + '''</span><b>مورد في الصين</b><span class="chip ok">أصلي</span><small>شراء بالدولار ومدة توريد</small></div>
  <div class="gn" id="g2"><span class="em">''' + svg('ship') + '''</span><b>شحن وحاوية</b><span class="chip ext">تطبيق خارجي</span><small>تتبع الحاوية وموعد الوصول</small></div>
  <div class="gn" id="g3"><span class="em">''' + svg('flag') + '''</span><b>الجمارك ونافذة</b><span class="chip no">بوابة نافذة / تطوير</span><small>التسجيل المسبق ACI على بوابة نافذة</small></div>
  <div class="gn" id="g4"><span class="em">''' + svg('box') + '''</span><b>المخزن</b><span class="chip ok">أصلي</span><small>تكلفة الاستيراد الحقيقية Landed Cost</small></div>
  <div class="gn" id="g5"><span class="em">''' + svg('store') + '''</span><b>الفروع</b><span class="chip ok">أصلي</span><small>كما هي</small></div>
  <div class="gn" id="g6"><span class="em">''' + svg('chart') + '''</span><b>التخطيط والتنبؤ</b><span class="chip mid">محدود</span><small>يدوي — دون سيناريوهات «ماذا لو»</small></div>
</div>
<div class="g3">
  <div class="card top" style="--c:#D93025"><span class="small">مدة التوريد</span><h3>من أسبوع… إلى 45–60 يومًا</h3><p>يجب الطلب قبل الموسم بشهرين — أي نحتاج إلى <b>التنبؤ</b>.</p></div>
  <div class="card top" style="--c:#D93025"><span class="small">العملة</span><h3>الشراء بالدولار</h3><p>يؤثر سعر الصرف على التكلفة — ويدعم Odoo تعدد العملات أصلًا.</p></div>
  <div class="card top" style="--c:#D93025"><span class="small">التكلفة الحقيقية</span><h3>شحن + جمارك + تأمين</h3><p>يجب توزيعها على كل قطعة (Landed Cost) — ويدعمها Odoo منذ الإصدار 8.</p></div>
</div>
<div class="row" style="gap:16px">
  <div class="card grow" style="flex-direction:row;gap:14px;align-items:center"><span class="chip f" style="background:var(--red)">الإجابة</span><p style="font-size:17px;color:var(--g9)">Odoo <b>ERP قوي في التنفيذ المحلي</b>… لكنه <b>ليس نظامًا لإدارة سلاسل الإمداد العالمية</b>: الحاويات والجمارك والتخطيط المتقدم تحتاج إلى حلول أخرى.</p></div>
</div>''', css='''
.gb2{display:flex;align-items:center;justify-content:space-between;padding:20px 26px;gap:26px}
.gn{position:relative;z-index:2;flex:1;background:#fff;border-radius:12px;box-shadow:var(--sh1);padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.gn .em{width:40px;height:40px;border-radius:50%;background:var(--red-l);display:grid;place-items:center}.gn .em svg{width:22px;height:22px;stroke:#D93025;fill:none;stroke-width:1.7}
.gn b{font-size:16px}.gn small{font-size:12px;color:var(--g7);line-height:1.4}.gn .chip{font-size:12px}
''', notes='هنا السؤال الكبير: لو النيل قررت تستورد من الصين؟ المورد والمخزن والفروع Odoo مغطيهم. لكن الحاوية محتاجة تطبيق خارجي، والجمارك والتسجيل المسبق في نافذة على بوابة نافذة نفسها أو تطوير خاص، والتخطيط محدود. يبقى Odoo قوي في التنفيذ المحلي، مش نظام سلاسل إمداد عالمية.')

# =============================================================================== 22 ERP vs GSCM + 15 functions
FUN = [('الموردين الدوليين','ok'),('الشراء من دول مختلفة','ok'),('تعدد العملات','ok'),('التنبؤ بالطلب','mid'),('إعادة الطلب Min/Max','ok'),
       ('مخازن وفروع متعددة','ok'),('الشحنات والحاويات','ext'),('إنتاج الموردين','mid'),('الجمارك ونافذة','no'),('تكلفة الاستيراد','ok'),
       ('تتبع الشحن الدولي','ext'),('شبكات متعددة المستويات','mid'),('التعامل مع الاضطرابات','mid'),('شركات في دول متعددة','ok'),('الربط بشركات الشحن','ok')]
fx = ''.join(f'<div class="fi {c} pop" style="--d:{i//3}"><i class="dot {c}"></i>{n}</div>' for i, (n, c) in enumerate(FUN))
S('functions', '15 وظيفة', 'global', hd('global', 'عند التوسع', 'ERP يسأل «ماذا حدث؟»… وGSCM يسأل «ماذا سيحدث؟»') + '''
<div class="row grow" style="gap:16px">
  <div class="col" style="width:360px;flex:none;gap:10px">
    <div class="card top" style="--c:#714B67"><span class="chip" style="align-self:flex-start">ERP — مثل Odoo</span><h3>تنفيذ وتسجيل</h3><p>أمر شراء، استلام، تحويل، فاتورة — من بيانات الشركة نفسها.</p></div>
    <div class="card top" style="--c:#1A73E8"><span class="chip" style="align-self:flex-start">GSCM — Blue Yonder / Kinaxis / o9</span><h3>تخطيط وتحسين</h3><p>«إذا تأخر المصنع أسبوعين وزاد الطلب على M بنسبة 20%… كيف أوزّع على 40 مخزنًا؟»</p></div>
  </div>
  <div class="col grow" style="gap:8px">
    <h3>15 وظيفة من وظائف سلاسل الإمداد العالمية — أين يقف Odoo منها؟</h3>
    <div class="fx grow">''' + fx + '''</div>
    <div class="row small" style="gap:16px"><span><i class="dot ok"></i> أصلي 8</span><span><i class="dot mid"></i> محدود 4</span><span><i class="dot ext"></i> تطبيق خارجي 2</span><span><i class="dot no"></i> بوابة حكومية / تطوير 1</span></div>
  </div>
</div>''', css='''
.fx{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fi{background:#fff;border-radius:10px;box-shadow:var(--sh1);padding:8px 12px;display:flex;align-items:center;gap:8px;font-size:15px;border-inline-start:4px solid var(--g3)}
.fi.ok{border-inline-start-color:var(--green)}.fi.mid{border-inline-start-color:var(--yellow)}.fi.ext{border-inline-start-color:#E8710A}.fi.no{border-inline-start-color:var(--red);background:var(--red-l)}
''', notes='الفرق بين النوعين: ERP بيسجّل وينفّذ، ونظام سلاسل الإمداد العالمية بيخطّط ويتنبأ. من 15 وظيفة عالمية، Odoo فيه 8 أصلي، 4 محدود، 2 محتاجين تطبيق خارجي، وواحدة — الجمارك — محتاجة بوابة نافذة أو تطوير.')

# =============================================================================== 23 compare global
S('compare-global', 'Odoo أمام الأنظمة العالمية', 'global', hd('global', 'عند التوسع', 'إذا أصبحت النيل شركة كبيرة: Odoo أمام الأنظمة العالمية') + tbl(
 ['', 'Odoo', 'NetSuite', 'Dynamics 365', 'SAP S/4HANA', 'Oracle Fusion', 'Blue Yonder / Kinaxis'], [
 ['النوع', 'ERP', 'ERP سحابي', 'ERP + سلاسل إمداد', 'ERP + تخطيط', 'ERP + سلاسل إمداد', 'تخطيط متخصص'],
 ['التخطيط المتقدم', '<span class="chip mid">محدود</span>', '<span class="chip mid">متوسط</span>', '<span class="chip ok">قوي</span>', '<span class="chip ok">قوي جدًا</span>', '<span class="chip ok">قوي</span>', '<span class="chip ok">تخصصه</span>'],
 ['فاتورة مصر', '<span class="chip ok">أصلية</span>', '<span class="chip mid">شريك</span>', '<span class="chip ok">أصلية</span>', '<span class="chip mid">شريك</span>', '<span class="chip na">غير مؤكد</span>', '—'],
 ['السعر', 'معلن', 'غير معلن', 'غير معلن', 'غير معلن', 'غير معلن', 'غير معلن'],
 ['يناسب', 'صغيرة ومتوسطة', 'متوسطة', 'متوسطة وكبيرة', 'كبيرة جدًا', 'كبيرة', 'كبيرة جدًا']], 'tbl') + '''
<div class="row" style="gap:16px;align-items:stretch;margin-top:8px">
  <div class="card grow" style="justify-content:center"><h3>الشركة الصغيرة مشكلتها <span class="ac">التنفيذ والرؤية</span></h3><p>وهذا ما يحله Odoo جيدًا.</p></div>
  <div class="card grow" style="justify-content:center"><h3>المتعددة الجنسيات مشكلتها <span class="ac">التخطيط والمخاطر</span></h3><p>وهذا ما يبرر الأنظمة المرتفعة التكلفة.</p></div>
</div>''', notes='لو النيل كبرت جدًا: Dynamics وSAP وOracle وأنظمة التخطيط المتخصصة. الفرق إن مشكلة الشركة الصغيرة التنفيذ، ومشكلة الكبيرة التخطيط والمخاطر.')

# =============================================================================== 24 map 50
MAP = [
 ('1. بنية تحتية سحابية', '#5F6368', [('aws','AWS','n'),('azure','Azure','n'),('google-cloud','Google Cloud','n'),('oci','Oracle OCI','n'),('alibaba-cloud','Alibaba Cloud','n'),('huawei-cloud','Huawei Cloud','y'),('ibm-cloud','IBM Cloud','n')]),
 ('2. ERP مؤسسي كبير', '#202124', [('sap-s4hana','SAP S/4HANA','p'),('oracle-fusion','Oracle Fusion','n'),('d365-scm','Dynamics 365 SCM','y'),('infor','Infor CloudSuite','n'),('ifs','IFS Cloud','n'),('epicor','Epicor Kinetic','n')]),
 ('3. ERP للصغيرة والمتوسطة', '#714B67', [('odoo','Odoo','y',1),('erpnext','ERPNext','p'),('netsuite','NetSuite','p'),('business-central','Business Central','p'),('sap-b1','SAP Business One','n'),('acumatica','Acumatica','n'),('sage-x3','Sage X3','n'),('zoho','Zoho Books','p')]),
 ('4. تخطيط متخصص', '#1A73E8', [('blue-yonder','Blue Yonder','n'),('kinaxis','Kinaxis','n'),('o9','o9 Solutions','n'),('sap-ibp','SAP IBP','n'),('anaplan','Anaplan','n'),('relex','RELEX','n'),('toolsgroup','ToolsGroup','n'),('logility','Logility','n'),('lokad','Lokad','n')]),
 ('5. مخازن ومخزون', '#1E8E3E', [('manhattan','Manhattan WMS','n'),('cin7','Cin7','n'),('katana','Katana','n'),('fishbowl','Fishbowl','n'),('unleashed','Unleashed','n')]),
 ('6. شحن وتتبع', '#12B5CB', [('flexport','Flexport','n'),('freightos','Freightos','n'),('project44','project44','n'),('fourkites','FourKites','n'),('shippeo','Shippeo','n'),('descartes','Descartes','n'),('cargowise','CargoWise','n'),('e2open','e2open','n'),('transporeon','Transporeon','n')]),
 ('7. مشتريات وموردين', '#E37400', [('ariba','SAP Ariba','n'),('coupa','Coupa','n'),('ivalua','Ivalua','n'),('jaggaer','JAGGAER','n')]),
 ('8. منصات حكومية مصرية', '#D93025', [('nafeza','نافذة / ACI','y'),('eta','الفاتورة الإلكترونية','y')]),
]
cats = ''
for i, (t, c, items) in enumerate(MAP):
    tiles = ''.join(f'<span class="mt{" hlt" if len(it) > 3 else ""}" data-logo="{it[0]}"><em class="eg {it[2]}"></em>{it[1]}</span>' for it in items)
    cats += f'<div class="mc pop" style="--d:{i};--c:{c}"><h3>{t}<small class="num">{len(items)}</small></h3><div class="mts">{tiles}</div></div>'
S('map', 'خريطة 50 منصة', 'global', '''
<header class="row" style="justify-content:space-between;align-items:flex-end"><div class="col" style="gap:2px"><div class="crumb"><span class="pill">عند التوسع</span><i>›</i><span>الخريطة</span></div><h1 style="font-size:28px">50 منصة سحابية لسلاسل الإمداد — من يفعل ماذا؟</h1></div>
<div class="row tiny" style="gap:14px"><span><i class="dot ok"></i> دليل على دعم مصر</span><span><i class="dot mid"></i> عن طريق شريك</span><span><i class="dot"></i> لم نجد دليلًا</span></div></header>
<div class="mg grow">''' + cats + '''</div>
<p class="tiny">لا نخلط: البنية التحتية ≠ ERP ≠ الحلول المتخصصة • التفاصيل والمصادر لكل منصة في «ملحق المنصات»</p>''', css='''
.s{padding:30px 44px 44px;gap:10px}
.mg{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:10px}
.mc{background:#fff;border-radius:12px;box-shadow:var(--sh1);border-top:4px solid var(--c);padding:10px 12px;display:flex;flex-direction:column;gap:6px;min-height:0}
.mc h3{font-size:15px;display:flex;justify-content:space-between}.mc h3 small{font-size:12px;color:var(--g7)}
.mts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.mt{position:relative;height:44px;display:flex;align-items:center;justify-content:center;padding:4px 6px;font-size:12px;text-align:center;line-height:1.2;border-radius:8px;background:var(--g0);font-weight:500}
.mt.hlt{background:var(--odoo-l);box-shadow:0 0 0 2px #714B67}
.mt .eg{position:absolute;top:4px;right:4px;width:7px;height:7px;border-radius:50%;background:var(--g5)}
.mt .eg.y{background:var(--green)}.mt .eg.p{background:var(--yellow)}
''', notes='الخريطة: 50 منصة في 8 فئات منفصلة — من غير ما نخلط البنية التحتية بالـ ERP بالحلول المتخصصة. Odoo في فئة الـ ERP للصغيرة والمتوسطة. الأخضر يعني لقينا دليل على دعم مصر، الأصفر عن طريق شريك، والرمادي لسه نسأل المورد.')

# =============================================================================== 25 decide
S('decide', 'متى أغيّر النظام؟', 'global', hd('global', 'القرار', 'بصفتي صاحب شركة النيل: متى أحتاج إلى أكثر من Odoo؟', 'إشارات تدل على الحاجة إلى حلول أكثر تخصصًا') + '''
<div class="row grow" style="gap:16px">
  <div class="col" style="flex:1.1;gap:10px">
    <button class="sg" data-k="imp"><i></i><span><b>بدأنا الاستيراد من الخارج</b><small>حاويات وجمارك ونافذة</small></span></button>
    <button class="sg" data-k="plan"><i></i><span><b>التنبؤ يتم على Excel ويستغرق أيامًا</b><small>40 مخزنًا ومواسم أكثر</small></span></button>
    <button class="sg" data-k="multi"><i></i><span><b>شركات في دول عديدة + مصانع خاصة</b><small>أصبحنا مجموعة</small></span></button>
    <button class="sg" data-k="upg"><i></i><span><b>كل ترقية أصبحت مشروعًا مكلفًا</b><small>تخصيصات متراكمة</small></span></button>
  </div>
  <div class="rec" id="rec"><span class="small" style="color:rgba(255,255,255,.85)">التوصية</span><h2 id="rt"></h2><p id="rd"></p><div class="row" id="rb" style="gap:8px;flex-wrap:wrap"></div></div>
</div>''', css='''
.sg{all:unset;cursor:pointer;display:flex;gap:14px;align-items:center;background:#fff;border-radius:12px;box-shadow:var(--sh1);padding:12px 18px;transition:all .2s}
.sg i{width:22px;height:22px;border-radius:6px;border:2px solid var(--g5);flex:none;display:grid;place-items:center}
.sg span{display:flex;flex-direction:column}.sg b{font-size:18px}.sg small{font-size:14px;color:var(--g7)}
.sg.on{box-shadow:0 0 0 2px var(--red),var(--sh1)}.sg.on i{background:var(--red);border-color:var(--red)}.sg.on i::after{content:'✓';color:#fff;font-size:14px}
.rec{flex:1;background:#714B67;color:#fff;border-radius:16px;padding:26px;display:flex;flex-direction:column;gap:12px;transition:background .3s;box-shadow:var(--sh2)}
.rec h2{font-size:30px;font-weight:400}.rec p{font-size:18px;line-height:1.6}
.rec .chip{background:rgba(255,255,255,.16);color:#fff;box-shadow:none}
.rec.c1{background:#1A73E8}.rec.c2{background:#12B5CB}.rec.c3{background:#202124}.rec.c4{background:#E37400}
''', js='''
var R={none:['Odoo يكفي','100% محلي: شراء من مصانع مصرية وبيع في 5 فروع — وكل ذلك أصلي في Odoo.',[],''],
 imp:['إضافة منصة شحن وتتبع بجانب Odoo','يبقى Odoo للتنفيذ، وتُربط منصة تتبع الحاويات بأوامر الشراء، ويتم التسجيل في نافذة عبر بوابتها.',['Freightos','Flexport','project44'],'c2'],
 plan:['إضافة أداة تخطيط بجانب Odoo','أداة تنبؤ تأخذ بيانات Odoo وتُعيد خطط شراء وتوزيع.',['RELEX','Lokad','ToolsGroup'],'c1'],
 multi:['التفكير في ERP مؤسسي','مجموعة شركات في دول عديدة ومصانع: هنا تبرر الأنظمة الكبيرة سعرها.',['Dynamics 365','NetSuite','SAP S/4HANA'],'c3'],
 upg:['مراجعة التنفيذ أولًا','قبل تغيير النظام: تقليل التخصيص والعودة إلى الإعدادات القياسية ومراجعة الشريك.',[],'c4']};
var on={};
function draw(){var o=['multi','plan','imp','upg'],k='none';for(var i=0;i<o.length;i++)if(on[o[i]]){k=o[i];break}
 var r=R[k],e=document.getElementById('rec');e.className='rec '+r[3];document.getElementById('rt').textContent=r[0];
 document.getElementById('rd').textContent=r[1]+((k!=='upg'&&on.upg)?' + إضافة إلى ذلك: مراجعة التنفيذ قبل أي انتقال.':'');
 document.getElementById('rb').innerHTML=r[2].map(function(n){return '<span class="chip">'+n+'</span>'}).join('');}
document.querySelectorAll('.sg').forEach(function(b){b.onclick=function(){on[b.dataset.k]=!on[b.dataset.k];b.classList.toggle('on',on[b.dataset.k]);draw()}});draw();
''', notes='القرار التفاعلي. من غير إشارات: Odoo كفاية لأننا محليين. لو بدأنا نستورد: نضيف منصة شحن وتتبع جنبه. لو التنبؤ بقى المشكلة: أداة تخطيط. لو بقينا مجموعة في دول كتير: ERP مؤسسي. ولو الترقيات بقت مكلفة: نراجع التنفيذ الأول. الأسماء أمثلة من الخريطة مش توصية بمنتج.')

# =============================================================================== 26 conclusion
S('conclusion', 'الخلاصة', 'global', hd('global', 'الخلاصة', 'لماذا Odoo لشركة النيل… ومتى ننتقل؟') + '''
<div class="tl2 grow">
  <div class="tn rise" style="--d:1"><span class="ic2" style="background:#FEF7E0;color:#B06000">''' + svg('book') + '''</span><b>دفاتر</b><small>تجميع في 3 أيام</small></div>
  <div class="tn rise" style="--d:2"><span class="ic2" style="background:#FEF7E0;color:#B06000">''' + svg('pc') + '''</span><b>كمبيوتر + فلاشة / دونجل</b><small>يوم — وأكثر عند حدوث مشكلة</small></div>
  <div class="tn now rise" style="--d:4"><span class="ic2" style="background:#714B67;color:#fff">''' + svg('cloud') + '''</span><b>Odoo على السحابة</b><small>لحظي — نحن هنا</small></div>
  <div class="tn rise" style="--d:5"><span class="ic2" style="background:#FCE8E6;color:#D93025">''' + svg('globe') + '''</span><b>Odoo + حلول متخصصة</b><small>عند الاستيراد أو التوسع</small></div>
</div>
<div class="g2">
  <div class="card top rise" style="--d:6;--c:#714B67"><h2>لماذا Odoo الآن؟</h2><p style="font-size:17px">شركة <b>محلية</b> بخمسة فروع: يغطي Odoo سلسلة الإمداد كلها من المصنع إلى العميل، بسعر معلن، ودعم أصلي للفاتورة المصرية، وانتشار واسع في مصر.</p></div>
  <div class="card top rise" style="--d:7;--c:#D93025"><h2>ومتى ننتقل؟</h2><p style="font-size:17px">عند <b>الاستيراد</b>، أو حين يصبح <b>التخطيط</b> هو المشكلة، أو عند <b>التوسع في دول متعددة</b> — وحينها غالبًا <b>نضيف</b> حلًا متخصصًا بجانب Odoo قبل أن <b>نستبدله</b>.</p></div>
</div>''', css='''
.tl2{display:flex;align-items:center;gap:0;position:relative}
.tl2::before{content:'';position:absolute;inset-inline:60px;top:50%;height:3px;background:linear-gradient(270deg,#F9AB00,#714B67 70%,#D93025)}
.tn{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;position:relative;z-index:1}
.ic2{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;box-shadow:var(--sh2)}
.ic2 svg{width:30px;height:30px;stroke:currentColor;fill:none;stroke-width:1.6}
.tn b{font-size:17px;background:var(--bg);padding:0 6px}.tn small{font-size:14px;color:var(--g7);background:var(--bg);padding:0 6px}
.tn.now .ic2{width:84px;height:84px;box-shadow:0 0 0 8px rgba(113,75,103,.15),var(--sh2)}
''', notes='الرحلة كلها: دفاتر، وبعدين كمبيوتر في كل فرع بالفلاشة والدونجل، وبعدين Odoo على الكلاود — وإحنا هنا. Odoo مناسب لأننا محليين. ولو استوردنا أو كبرنا، نضيف حلول متخصصة جنبه قبل ما نستبدله.')

# =============================================================================== 27 thanks
S('thanks', 'شكرًا', 'nile', '''
<div class="col grow" style="align-items:center;justify-content:center;text-align:center;gap:18px">
  <div class="row" style="gap:6px"><i class="gb" style="background:#4285F4"></i><i class="gb" style="background:#EA4335"></i><i class="gb" style="background:#FBBC04"></i><i class="gb" style="background:#34A853"></i></div>
  <h1 class="rise" style="font-size:64px;font-weight:300">شكرًا… أسئلتكم؟</h1>
  <p class="lead rise" style="--d:1">الملفات المصاحبة: التقرير المرجعي عن Odoo وسلاسل الإمداد • ملحق الـ 50 منصة بالمصادر</p>
  <p class="small rise" style="--d:2">أرقام شركة النيل افتراضية للتوضيح • أسعار Odoo وتواريخ الإصدارات من مصادر منشورة</p>
</div>''', css='.gb{width:34px;height:6px;border-radius:3px;display:block}', notes='شكرًا لحسن استماعكم. جاهز للأسئلة.', foot=False)


# ---- agenda: built from the slides that really exist in each part, so it always matches the deck
col = {'nile': '#1A73E8', 'before': '#E37400', 'cloud': '#4285F4', 'choice': '#1E8E3E', 'after': '#9334E6', 'global': '#D93025'}
partOf = lambda sl: sl['html'].split('class="s p-', 1)[1].split('"', 1)[0].split()[0]
cards, nlines = [], []
for k, (part, pname) in enumerate(PARTS):
    idx = [i for i, sl in enumerate(SLIDES) if partOf(sl) == part and sl['id'] not in ('cover', 'agenda', 'thanks')]
    first, last = idx[0] + 1, idx[-1] + 1
    items = ''.join(f'<li data-go="{SLIDES[i]["id"]}"><span class="num">{i+1}</span>{SLIDES[i]["title"].split(" — ")[0].split(":")[0]}</li>' for i in idx[:5])
    more = (f'<li class="more">+ شريحة أخرى</li>' if len(idx) == 6 else f'<li class="more">+ {len(idx) - 5} شرائح أخرى</li>') if len(idx) > 5 else ''
    rng = f'الشريحة {first}' if first == last else f'الشرائح {first}–{last}'
    cards.append(f'<div class="ag rise" style="--d:{k};--c:{col[part]}" data-go="{SLIDES[idx[0]]["id"]}"><div class="agh"><span class="num">{k+1:02d}</span><small>{rng}</small></div><b>{pname}</b><ul>{items}{more}</ul></div>')
    cnt = len(idx); nlines.append(f'{k+1}) {pname}: ' + ('شريحة واحدة' if cnt == 1 else 'شريحتين' if cnt == 2 else f'{cnt} شرايح' if cnt <= 10 else f'{cnt} شريحة'))
ag = '<i class="agar">←</i>'.join(cards)
html = hd('nile', 'خريطة العرض', f'الرحلة في {len(PARTS)} محطات') + f'<div class="agw grow">{ag}</div>' + """
<div class="card rise" style="--d:7;flex-direction:row;align-items:center;gap:14px">""" + ic('flag') + """<p style="font-size:17px;color:var(--g9)">كل شريحة شرح يصحبها <b>كارت جانبي بعنوان «على شركة النيل»</b> يوضح أثر الفكرة على الشركة.</p></div>"""
ag_slide = next(sl for sl in SLIDES if sl['id'] == 'agenda')
ag_slide['html'] = ag_slide['html'].replace('@@AGENDA@@', html)
ag_slide['css'] = """
.agw{display:flex;align-items:stretch;gap:4px}
.ag{flex:1;background:#fff;border-radius:14px;box-shadow:var(--sh1);padding:14px 12px;display:flex;flex-direction:column;gap:6px;border-top:5px solid var(--c);cursor:pointer;transition:box-shadow .2s}
.ag:hover{box-shadow:var(--sh2)}
.agh{display:flex;justify-content:space-between;align-items:baseline}.agh .num{font-size:30px;color:var(--c);font-weight:300}.agh small{font-size:12px;color:var(--g7)}
.ag b{font-size:18px}
.ag ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
.ag li{font-size:13px;color:var(--g7);display:flex;gap:6px;align-items:baseline;line-height:1.4;border-radius:6px;padding:2px 4px}
.ag li:hover{background:var(--g1);color:var(--g9)}
.ag li .num{font-size:11px;color:var(--c);min-width:16px}.ag li.more{color:var(--g5)}
.agar{font-style:normal;color:var(--g5);font-size:18px;align-self:center}
"""
ag_slide['js'] = "document.querySelectorAll('[data-go]').forEach(function(e){e.addEventListener('click',function(ev){ev.stopPropagation();parent.postMessage({slidesGoto:e.dataset.go},'*')})});"
ag_slide['notes'] = 'الرحلة ' + str(len(PARTS)) + ' محطات: ' + '، '.join(nlines) + '. وفي كل شريحة شرح هتلاقوا كارت ملوّن على جنب بعنوان «على شركة النيل».'

deck = {
  'slug': 'odoo-cloud', 'title': TITLE,
  'description': 'رحلة شركة النيل (شركة ملابس محلية بـ 5 فروع) من الدفاتر للفلاشة والدونجل للكلاود: يعني إيه كلاود، ليه Odoo، داشبوردات تفاعلية قبل وبعد، عيوب Odoo، ولو استوردنا — و50 منصة.',
  'subject': 'إدارة حلول الأعمال السحابية', 'category': 'ماجستير', 'lang': 'ar', 'dir': 'rtl',
  'transition': 'fade', 'visibility': 'public', 'order': 1, 'updated': '2026-12-20',
  'head': HEAD, 'slides': SLIDES,
}
OUT.write_text(json.dumps(deck, ensure_ascii=False, indent=2) + '\n')
print(len(SLIDES), 'slides')
