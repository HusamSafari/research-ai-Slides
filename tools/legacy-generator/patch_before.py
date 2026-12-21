import json
p = '/home/claude/deckgen/build2.py'
s = open(p).read()

def R(a, b):
    global s
    if a not in s:
        raise SystemExit('miss: ' + a[:80])
    s = s.replace(a, b)

R("""        data = ','.join([f'{p}b{i}>{p}hq[paper tok st1]' for i in range(5)] + [f'{p}wh>{p}hq[paper tok st1]'] +
                        [f'{p}b{i}>{p}hq[paper tok st2]' for i in range(5)] + [f'{p}wh>{p}hq[paper tok st2]'] +
                        [f'{p}b{i}>{p}hq[usb tok st3]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st3]'])""",
"""        data = ','.join([f'{p}b{i}>{p}hq[paper tok st1 e-{p}b{i}]' for i in range(5)] + [f'{p}wh>{p}hq[paper tok st1 e-{p}wh]'] +
                        [f'{p}b{i}>{p}hq[usb tok st2 e-{p}b{i}]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st2 e-{p}wh]'])""")
R("""        data = ','.join([f'{p}b{i}>{p}hq[usb tok st3]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st3]'] +""",
  """        data = ','.join([f'{p}b{i}>{p}hq[usb tok st2]' for i in range(5)] + [f'{p}wh>{p}hq[usb tok st2]'] +""")
R(""".fb[data-st="1"] svg.wires :is(.st2,.st3,.st4),.fb[data-st="2"] svg.wires :is(.st1,.st3,.st4),.fb[data-st="3"] svg.wires :is(.st1,.st2,.st4),.fb[data-st="4"] svg.wires :is(.st1,.st2,.st3){opacity:0}""",
  """.fb[data-st="1"] svg.wires :is(.st2,.st4),.fb[data-st="2"] svg.wires :is(.st1,.st4),.fb[data-st="4"] svg.wires :is(.st1,.st2){opacity:0}
.fn.inc{border-color:#D93025;box-shadow:0 0 0 4px #FCE8E6}.fn.inc .em{background:#FCE8E6}.fn.inc .em svg{stroke:#D93025}
.fb svg.wires path.hit{stroke:#D93025!important;stroke-dasharray:3 6!important;animation:none!important;opacity:1!important}""")
R("""  var b={1:['دفتر','دفتر'],2:['كمبيوتر','كمبيوتر'],3:['كمبيوتر + فلاشة','فلاشة'],4:['Odoo POS','Odoo']}[st];""",
  """  var b={1:['دفتر'],2:['كمبيوتر + فلاشة'],4:['Odoo POS']}[st];""")
R("""<span class="lg-usb"><i style="background:#E8710A"></i>فلاشة USB</span>""", """<span class="lg-usb"><i style="background:#E8710A"></i>فلاشة / دونجل</span>""")

RISKS = {
 1: [('مدير فرع اتأخر في إرسال الأرقام', 'mid', 'حوالي مرة في الشهر', 'xb4', 'إجازة أو مرض أو زحمة: أرقام فرع أسيوط توصل متأخر يوم أو يومين، والإجمالي كله يستنى.'),
     ('غلطة في نقل أو جمع الأرقام', 'hi', 'كل أسبوع تقريبًا', 'xhq', 'الرقم بيتكتب 3 مرات (الدفتر ← التليفون ← دفتر الحسابات). الغلط يتكشف آخر الشهر ومراجعته تاخد يوم.'),
     ('دفتر ضاع أو اتبهدل', 'lo', 'مرة أو مرتين في السنة', 'xb1', 'دفتر فرع الجيزة اتبل أو اتقطع منه ورق: أسبوع مبيعات من غير سجل، فنعتمد على الخزنة وذاكرة الموظفين.'),
     ('فرق جرد ملوش تفسير', 'hi', 'كل جرد (كل 3 شهور)', 'xwh', 'الدفاتر بتقول رقم والرف بيقول رقم تاني — مطابقة الجرد حوالي 85% بس.')],
 2: [('الفلاشة ضاعت أو الملف باظ', 'mid', 'مرة كل شهرين أو 3', 'xb2', 'المندوب رجع من غير ملف فرع إسكندرية: لازم حد يرجع يسحب الداتا من الكمبيوتر تاني — والإجمالي يتأخر يوم كمان.'),
     ('الدونجل: النت ضعيف أو الباقة خلصت', 'hi', 'كل أسبوع في الفروع البعيدة', 'xb4', 'فرع أسيوط بيبعت الملف بالإيميل على دونجل 3G: الملف ما اتبعتش… فيوصل تاني يوم.'),
     ('كمبيوتر الفرع باظ / الهارد اتحرق', 'lo', 'حوالي مرة في السنة (على 5 فروع)', 'xb3', 'البرنامج لوكال ومفيش نسخة احتياطية: بيانات فرع المنصورة من آخر فلاشة لحد النهارده راحت، ونعيد إدخالها من الفواتير الورقية في 2–3 أيام.'),
     ('فيروس اتنقل بالفلاشة', 'lo', 'مرة أو مرتين في السنة', 'xhq', 'نفس الفلاشة بتلف على 6 أجهزة: فيروس واحد يوقف أجهزة الإدارة نص يوم لحد ما تتنضف.'),
     ('نسختين مختلفتين من نفس الملف', 'mid', 'تقريبًا كل شهر', 'xhq', 'ملف اتنسخ مرتين باسمين مختلفين: أرقام متضاربة في تقرير الإدارة، ولازم مراجعة يدوية.')]}

HTML = """
<header class="row" style="justify-content:space-between;align-items:flex-end">
  <div class="col" style="gap:4px"><div class="crumb"><span class="pill">قبل الكلاود</span><i>›</i><span>داشبورد تفاعلي</span></div><h1>قبل الكلاود: مرحلتين… وكل مرحلة ليها مخاطرها</h1></div>
  <div class="seg"><button data-s="1" class="on"><span class="n">1</span>دفاتر يدوي</button><button data-s="2"><span class="n">2</span>كمبيوتر في كل فرع + فلاشة / دونجل</button></div>
</header>
<div class="row grow" style="gap:14px">
  @@BOARD@@
  <aside class="col card" style="width:390px;flex:none;gap:7px;padding:12px 16px">
    <h3 id="stt" style="font-size:17px"></h3>
    <p id="std" style="font-size:13.5px;line-height:1.5"></p>
    <div class="col" id="mets" style="gap:5px"></div>
    <div class="row" style="justify-content:space-between;align-items:baseline;margin-top:4px"><h3 style="font-size:15px">إيه اللي ممكن يحصل؟ <span class="tiny">اضغط</span></h3><span class="tiny">التكرار تقديري</span></div>
    <div class="col" id="risks" style="gap:4px"></div>
    <div class="inc-box" id="incb"></div>
  </aside>
</div>"""

CSS = """
.mt span{font-size:13px}.mt b{font-size:15px}.mt .bar{height:7px}
.rk2{all:unset;cursor:pointer;display:grid;grid-template-columns:10px 1fr auto;gap:8px;align-items:center;font-size:13.5px;padding:4px 8px;border-radius:8px;background:var(--g0)}
.rk2 i{width:9px;height:9px;border-radius:50%}.rk2 small{font-size:11.5px;color:var(--g7);white-space:nowrap}
.rk2.on{background:var(--red-l);box-shadow:inset 0 0 0 1.5px #D93025}
.inc-box{font-size:13px;line-height:1.55;background:var(--g0);border-radius:8px;padding:8px 10px;color:var(--g7);min-height:62px}
.inc-box.on{background:#FCE8E6;color:#A50E0E}
"""

JS = """
var RISKS=@@RISKS@@;
var LV={hi:['#D93025','عالي'],mid:['#F9AB00','متوسط'],lo:['#9AA0A6','نادر']};
var M=[['تجميع مبيعات كل الفروع',[100,33],['3 أيام','يوم — الفلاشة بتوصل آخر اليوم']],
 ['تجميع الفلوس (الخزنة والتوريد)',[100,33],['3 أيام','يوم']],
 ['تقفيل حسابات الشهر',[100,50],['10 أيام','5 أيام']],
 ['طلب تحويل بضاعة لفرع',[100,25],['يوم كامل','6 ساعات']],
 ['مطابقة الجرد',[85,93],['85%','93%']]];
var D={1:['المرحلة 1: دفاتر يدوي','كل فرع بيكتب البيع في دفتر. آخر الأسبوع مدير الفرع يبعت الأرقام بالتليفون، والحسابات تكتبها تاني.'],
 2:['المرحلة 2: كمبيوتر في كل فرع + فلاشة / دونجل','كل فرع عنده كمبيوتر وبرنامج كاشير لوكال. آخر اليوم الملف بيتنقل على فلاشة مع مندوب، أو بيتبعت إيميل على دونجل 3G. كل الداتا عند المدير آخر اليوم… لو مفيش مشكلة.']};
var curS=1,HINT='اختار احتمال من فوق تشوف أثره على الخريطة';
function clearInc(){document.querySelectorAll('.fb .fn.inc').forEach(function(n){n.classList.remove('inc')});
 document.querySelectorAll('.fb svg.wires .hit').forEach(function(e){e.classList.remove('hit')});
 var b=document.getElementById('incb');b.className='inc-box';b.textContent=HINT;}
function risk(i){var btn=document.querySelectorAll('.rk2')[i],r=RISKS[curS][i],was=btn.classList.contains('on');
 clearInc();document.querySelectorAll('.rk2').forEach(function(x){x.classList.remove('on')});if(was)return;
 btn.classList.add('on');var n=document.getElementById(r[3]);if(n)n.classList.add('inc');
 document.querySelectorAll('.fb svg.wires .e-'+r[3]+'.st'+curS).forEach(function(e){e.classList.add('hit')});
 var b=document.getElementById('incb');b.className='inc-box on';b.innerHTML='<b>'+r[0]+'</b> • '+r[2]+'<br>'+r[4];}
function stage(s){curS=s;board.dataset.st=s;btns.forEach(function(b){b.classList.toggle('on',+b.dataset.s===s)});fmtBadges(s);clearInc();
 document.getElementById('stt').textContent=D[s][0];document.getElementById('std').textContent=D[s][1];
 document.getElementById('mets').innerHTML=M.map(function(r,i){var w=r[1][s-1];
  return '<div class="mt"><span>'+r[0]+'</span><b>'+r[2][s-1]+'</b><div class="bar"><i style="width:'+w+'%;background:'+(i==4?'#1E8E3E':'#E37400')+'"></i></div></div>'}).join('');
 document.getElementById('risks').innerHTML=RISKS[s].map(function(r,i){return '<button class="rk2" data-i="'+i+'"><i style="background:'+LV[r[1]][0]+'"></i><span>'+r[0]+'</span><small>'+r[2]+'</small></button>'}).join('');
 document.querySelectorAll('.rk2').forEach(function(b){b.onclick=function(){risk(+b.dataset.i)}});}
btns.forEach(function(b){b.onclick=function(){stage(+b.dataset.s)}});
stage(2);
document.addEventListener('slide:enter',function(){stage(1)});
"""

NOTES = 'ده داشبورد «قبل»، وفيه مرحلتين. الأولى: دفاتر يدوي — تجميع المبيعات والفلوس بياخد 3 أيام. التانية: كمبيوتر في كل فرع، والملف بيروح آخر اليوم على فلاشة مع مندوب أو بالإيميل على دونجل — فالتجميع بقى يوم، لأن كل الداتا لازم تكون عند المدير آخر اليوم. بس دوسوا على الاحتمالات: الفلاشة ممكن تضيع ونرجع نسحب الداتا، الدونجل النت بتاعه يقع، والكمبيوتر ممكن يتحرق والبرنامج لوكال من غير نسخة احتياطية فالبيانات تضيع. التكرار تقديري لشركة بحجم النيل.'

a = s.index("S('before', 'قبل الكلاود — داشبورد'")
b = s.index("# =============================================================================== 5 the need")
open('/home/claude/deckgen/before_parts.json', 'w').write(json.dumps({'html': HTML, 'css': CSS, 'js': JS.replace('@@RISKS@@', json.dumps(RISKS, ensure_ascii=False)), 'notes': NOTES}, ensure_ascii=False))
new = """BP = json.loads(open(pathlib.Path(__file__).parent / 'before_parts.json').read())
S('before', 'قبل الكلاود — داشبورد', 'before', BP['html'].replace('@@BOARD@@', before_board('x')) + ASSUME, css=BOARD_CSS + BP['css'], js=STAGES_JS + BP['js'], notes=BP['notes'])

"""
s = s[:a] + new + s[b:]

# after slide
R('<button data-s="3">قبل: الفلاشة</button>', '<button data-s="2">قبل: الفلاشة والدونجل</button>')
R("document.getElementById('stt').textContent=s==4?'بعد: Odoo على الكلاود':'قبل: الفلاشة';", "document.getElementById('stt').textContent=s==4?'بعد: Odoo على الكلاود':'قبل: الفلاشة والدونجل';")
R("document.addEventListener('slide:enter',function(){stage(3);setTimeout(function(){stage(4)},1800)});", "document.addEventListener('slide:enter',function(){stage(2);setTimeout(function(){stage(4)},1800)});")
R("var M=[['تجميع مبيعات كل الفروع','يوم','لحظي',100,2],['تقفيل", "var M=[['تجميع مبيعات كل الفروع','يوم','لحظي',100,2],['تجميع الفلوس','يوم','لحظي',100,2],['تقفيل")
R("['مقاسات ضايعة على الزبون','12%','4%',100,33],", "['مقاسات ضايعة على الزبون','12%','4%',100,33],['بيانات ضايعة لو جهاز باظ','أيام','صفر — نسخة على الكلاود',100,2],")
R("رحلة شركة النيل: من الدفاتر… للفلاشة… للكلاود", "رحلة شركة النيل: من الدفاتر… للفلاشة والدونجل… للكلاود")
R("<span>فلاشة</span></div>", "<span>فلاشة / دونجل</span></div>")
R("'دفاتر ← كمبيوتر ← فلاشة'", "'دفاتر ← كمبيوتر + فلاشة / دونجل'")
R("""<b>كمبيوتر في كل فرع</b><small>يومين</small></div>""", """<b>كمبيوتر + فلاشة / دونجل</b><small>يوم — وأكتر لو حصلت مشكلة</small></div>""")
a = s.index("""  <div class="tn rise" style="--d:3">""")
b = s.index("</div>", s.index("<b>الفلاشة</b>")) + len("</div>")
s = s[:a] + s[b:].lstrip('\n')
s = s.replace("الرحلة كلها: دفاتر، كمبيوتر، فلاشة،", "الرحلة كلها: دفاتر، وبعدين كمبيوتر في كل فرع بالفلاشة والدونجل،")
s = s.replace("من الدفاتر للفلاشة للكلاود", "من الدفاتر للفلاشة والدونجل للكلاود")
s = s.replace("<span>قبل (الفلاشة)</span>", "<span>قبل (الفلاشة / الدونجل)</span>")
s = s.replace("'أ) نفضل على الفلاشة'", "'أ) نفضل على الفلاشة والدونجل'")
open(p, 'w').write(s)
print('patched')
