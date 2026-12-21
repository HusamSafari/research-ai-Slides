/* Slides — UI strings (Arabic / English). The interface language follows the
   user's choice (saved locally), else the browser language. Deck language is
   independent and comes from each deck.json. */
(function (g) {
  'use strict';
  var S = {
    ar: {
      library: 'مكتبة العروض', search: 'ابحث عن عرض…', all: 'الكل', slides: 'شريحة', open: 'عرض', edit: 'تعديل',
      newDeck: 'عرض جديد', empty: 'لا توجد عروض مطابقة.', subject: 'الموضوع', category: 'التصنيف', updated: 'آخر تحديث',
      tagline: 'منصة عروض تقديمية ثابتة وقابلة لإعادة الاستخدام — عربي وإنجليزي.',
      home: 'المكتبة', toc: 'الفهرس', overview: 'نظرة عامة', fullscreen: 'ملء الشاشة', notes: 'وضع المقدم',
      editText: '✎ تعديل النص بالضغط', insText:'إضافة نص', togList:'إظهار / إخفاء قائمة الشرائح', togProps:'إظهار / إخفاء لوحة الكود والمعلومات',  insImgFail:'تعذّر قراءة الصورة',  insNewText:'نص جديد', insNumLabel:'وصف الرقم', insImage:'إضافة صورة', insFile:'إضافة مرفق (ملف للتنزيل)', insNum:'إضافة رقم', fmtSmaller:'تصغير', fmtBigger:'تكبير', fmtColor:'لون الخط', fmtBg:'لون الخلفية', fmtBold:'عريض', fmtItalic:'مائل', fmtRight:'يمين', fmtCenter:'وسط', fmtLeft:'يسار', fmtDelete:'حذف العنصر (Delete)', fmtClose:'إلغاء التحديد (Esc)', saveNow:'احفظ الآن (Ctrl+S)', savedAt:'اتحفظت', lastVer:'آخر نسخة', notSaved:'لسه ما اتحفظتش', insBig:'الملف كبير (الحد الأقصى 1.5 ميجا)', insDone:'اتضاف — اسحب ✥ لتحريكه', insDeleted:'اتحذف العنصر', fmtNoSel:'اضغط على أي عنصر لتنسيقه',  dataBtn: 'البيانات', dataHelp: 'الأرقام الأساسية في العرض. غيّر الرقم هنا فيتغيّر في كل الشرائح اللي بتعرضه. لإضافة رقم جديد، لفّ القيمة في HTML بـ <span data-k="اسم">…</span> وأضفه في deck.data.', dataIn: 'يظهر في', dataPlaces: 'مكان', unpub: '● تعديلات لم تُنشر', unpubOk: '✓ مطابق للمنشور', unpubTip: 'مسودتك مختلفة عن النسخة على GitHub. اضغط للنشر.', ghSave: 'احفظ في المستودع (commit)', ghToken: 'توكن GitHub (بيتمسح لما تقفل التبويب)', ghSaved: 'اتحفظ في GitHub. Cloudflare هينشر خلال دقيقة أو اتنين.', ghChanged: 'الملف على GitHub اتغيّر بعد ما فتحت المحرر. ما اتحفظش حاجة عشان ما نمسحش شغل غيرك. صدّر نسخة JSON وراجع الفرق.', ghFail: 'فشل الحفظ في GitHub', ghHelp: 'توكن بصلاحية Contents: Read and write على مستودع واحد فقط. بيتخزن في هذا التبويب بس ومش بيتكتب في أي ملف.', bkOn: '💾 نسخة احتياطية على جهازك', bkNeed: '💾 فعّل النسخ الاحتياطي', bkChoose: 'اختر مجلد للنسخ الاحتياطية', bkSaved: 'نسخة احتياطية اتكتبت', bkNone: 'المتصفح ده مش بيدعم اختيار مجلد. استخدم Export JSON.',  versions: 'النسخ المحفوظة', versionsHelp: 'كل حفظ بيتخزن هنا في المتصفح (آخر 40 نسخة). تقدر ترجع لأي نسخة، والرجوع نفسه بيتحفظ كنسخة جديدة فمفيش حاجة بتتمسح.', close: 'إغلاق', lastSave: 'آخر حفظ', verNo: 'نسخة', verRestore: 'رجّع النسخة دي', verCurrent: 'النسخة الحالية', verSlides: 'شريحة', verEmpty: 'مفيش نسخ محفوظة لسه.', verRestored: 'اترجعت النسخة', verBefore: 'قبل فتح النسخة المنشورة', verBeforeRestore: 'قبل الرجوع لنسخة قديمة', verStart: 'أول فتح للمحرر', draftStale: 'النسخة المنشورة من العرض اتغيّرت بعد آخر مسودة محلية عندك. موافق = افتح النسخة المنشورة الجديدة (والمسودة القديمة تتحفظ كنسخة احتياطية في المتصفح). إلغاء = كمّل على مسودتك القديمة.', fmtParent: '⬆ العنصر الأب', fmtReset: '↺ رجّع الشكل', fmtMoveHint: 'للتحريك: اسحب ✥ على السلايد أو Alt + الأسهم', fmtSaved: 'اتحفظ التنسيق', fmtNotFound: 'العنصر ده بيتكوّن من الكود — غيّره من تبويب CSS أو JavaScript', textSaved: 'اتعدّل النص', textNotFound: 'النص ده متكرر أو بيتكوّن من الكود — عدّله من تبويب HTML أو JavaScript',
      slideLog: 'سجل التغييرات لهذه الشريحة', logAdded: 'اتضافت', logEdited: 'اتعدّلت', logRemoved: 'اتشالت', logNone: 'مفيش تغييرات مسجّلة لسه.',
      changes: 'سجل التغييرات', lastChange: 'آخر تعديل', slideN: 'الشريحة', allSlides: 'كل الشرايح', changesOf: 'سجل تغييرات', changeCount: 'تغيير',
      gateTitle: 'ادخل كلمة السر', gateHint: 'هذه المنصة خاصة. اكتب كلمة السر للمتابعة.', gatePass: 'كلمة السر', gateEnter: 'دخول', gateWrong: 'كلمة السر غير صحيحة',
      script: 'سكريبت المقدم', scriptTitle: 'سكريبت المقدم', scriptSlide: 'الشريحة', scriptSay: 'النقاط التي سأقولها',
      scriptDocx: 'سكريبت المقدم — Word (.docx)', scriptDocxHint: 'جدول: رقم الشريحة وصورتها والنقاط من ملاحظات المقدم',
      scriptPrint: 'سكريبت المقدم — طباعة / PDF', scriptPrintHint: 'نفس الجدول في صفحة جاهزة للطباعة أو الحفظ PDF', popupBlocked: 'المتصفح منع فتح الصفحة — اسمح بالنوافذ المنبثقة للموقع',
      download: 'تنزيل', dlPdf: 'PDF', dlPdfHint: 'ملف PDF — صفحة لكل شريحة', dlPptx: 'PowerPoint (.pptx)', dlPptxHint: 'يفتح في PowerPoint وKeynote، مع ملاحظات المقدم',
      dlGoogle: 'Google Slides', dlGoogleHint: 'يترفع على Google Drive ويتحوّل لعرض Google Slides', dlGoogleHintFile: 'ملف .pptx جاهز تفتحه في Google Slides',
      dlPrint: 'طباعة / حفظ PDF من المتصفح', dlPrintHint: 'نص حقيقي قابل للتحديد', dlHtmlHint: 'ملف HTML واحد يشتغل من غير نت',
      dlWorking: 'جارٍ تجهيز الملف…', dlSlide: 'الشريحة', dlBuilding: 'بنجمّع الملف…', dlUploading: 'بنرفع على Google Drive…', dlDone: 'الملف اتنزّل',
      dlGoogleDone: 'العرض جاهز في Google Slides', dlOpenGoogle: 'افتح Google Slides', dlFailed: 'ما قدرناش نجهّز الملف',
      dlGoogleSteps: 'في Google Slides: ملف ← فتح ← رفع، واختار ملف .pptx اللي اتنزّل.',
      pdf: 'تصدير PDF', offline: 'تنزيل نسخة أوفلاين', review: 'ملاحظات المراجعة', copyLink: 'نسخ رابط الشريحة',
      copied: 'تم نسخ الرابط', building: 'جارٍ تجهيز الملف…', close: 'إغلاق', loading: 'جارٍ التحميل…',
      notFound: 'العرض غير موجود.', draftBadge: 'مسودة محلية', help: 'اختصارات',
      keys: '← → تنقّل · Esc نظرة عامة · F ملء الشاشة · S وضع المقدم · T الفهرس · ? المساعدة',
      langSwitch: 'English', docs: 'طريقة إضافة عرض',
      settings: 'إعدادات العرض', importJson: 'استيراد JSON', exportJson: 'تصدير JSON', publish: 'النشر على GitHub', present: 'تشغيل العرض',
      slidesTitle: 'الشرائح', add: 'شريحة', duplicate: 'تكرار', moveUp: 'لأعلى', moveDown: 'لأسفل', 'delete': 'حذف', content: 'المحتوى',
      apply: 'تطبيق', chooseTemplate: 'اختر قالب الشريحة', cancel: 'إلغاء', fTitle: 'العنوان', fDesc: 'الوصف', fSubject: 'الموضوع',
      fCategory: 'التصنيف', fLang: 'اللغة والاتجاه', fTheme: 'الثيم', fTransition: 'الانتقال', fFooter: 'تذييل الشرائح', discard: 'حذف المسودة المحلية',
      save: 'حفظ', saved: 'تم الحفظ محليًا', confirmDelete: 'حذف هذه الشريحة؟', confirmDiscard: 'حذف المسودة المحلية والرجوع للنسخة المنشورة؟',
      template: 'القالب', tone: 'لون الجزء', slideId: 'معرّف الشريحة (للروابط)', notes: 'ملاحظات المقدم', flags: 'ملاحظات المراجعة',
      invalidJson: 'JSON غير صالح', imported: 'تم الاستيراد', draft: 'مسودة محلية', published: 'النسخة المنشورة',
      uploadImg: 'رفع صورة', addItem: 'إضافة عنصر', remove: 'حذف', transitionSlide: 'انتقال الشريحة', defaultOpt: 'افتراضي',
      addHtmlFile: 'إضافة ملف HTML', rerun: 'إعادة التشغيل', slideInfo: 'بيانات الشريحة', fSlideTitle: 'عنوان الشريحة (للفهرس)',
      fHead: 'قالب العرض المشترك: CSS/JS/HTML يُضاف لكل الشرائح (داخل <head>)',
      hintHtml: 'اكتب HTML الشريحة (مساحة 1280×720)، أو ألصق صفحة HTML كاملة تبدأ بـ <!DOCTYPE html>. الصور: img/اسم-الملف داخل مجلد العرض.',
      hintCss: 'CSS خاص بهذه الشريحة. متاح: var(--ink) var(--bg) var(--card) var(--slate) var(--brass) var(--olive) var(--night) var(--gold) var(--font).',
      hintJs: 'JavaScript يعمل بعد تحميل الشريحة، داخل بيئة معزولة (حاسبات، رسوم، تفاعل). Ctrl+Enter لإعادة التشغيل.',
      newSlug: 'عرض-جديد', bigImage: 'الصورة كبيرة؛ الأفضل وضعها في مجلد img داخل العرض على GitHub.'
    },
    en: {
      library: 'Presentation library', search: 'Search presentations…', all: 'All', slides: 'slides', open: 'Present', edit: 'Edit',
      newDeck: 'New presentation', empty: 'No matching presentations.', subject: 'Subject', category: 'Category', updated: 'Updated',
      tagline: 'A static, reusable presentation platform — Arabic and English.',
      home: 'Library', toc: 'Contents', overview: 'Overview', fullscreen: 'Full screen', notes: 'Presenter mode',
      editText: '✎ Click to edit text', insText:'Add text', togList:'Show / hide the slide list', togProps:'Show / hide the code and info panel',  insImgFail:'Could not read the image',  insNewText:'New text', insNumLabel:'Number label', insImage:'Add image', insFile:'Add attachment (downloadable file)', insNum:'Add number', fmtSmaller:'Smaller', fmtBigger:'Bigger', fmtColor:'Text colour', fmtBg:'Background colour', fmtBold:'Bold', fmtItalic:'Italic', fmtRight:'Right', fmtCenter:'Center', fmtLeft:'Left', fmtDelete:'Delete element (Delete)', fmtClose:'Deselect (Esc)', saveNow:'Save now (Ctrl+S)', savedAt:'Saved', lastVer:'Last version', notSaved:'Not saved yet', insBig:'File too large (max 1.5 MB)', insDone:'Added — drag ✥ to move it', insDeleted:'Element deleted', fmtNoSel:'Click an element to format it',  dataBtn: 'Data', dataHelp: 'The key figures in the deck. Change one here and it changes on every slide that shows it. To add a figure, wrap its value in the HTML as <span data-k="name">…</span> and add it to deck.data.', dataIn: 'Shown in', dataPlaces: 'places', unpub: '● Unpublished changes', unpubOk: '✓ Same as published', unpubTip: 'Your draft differs from the version on GitHub. Click to publish.', ghSave: 'Save to repository (commit)', ghToken: 'GitHub token (cleared when you close this tab)', ghSaved: 'Saved to GitHub. Cloudflare will deploy in a minute or two.', ghChanged: 'The file on GitHub changed after you opened the editor. Nothing was saved so nobody\'s work is overwritten. Export a JSON copy and compare.', ghFail: 'Saving to GitHub failed', ghHelp: 'A token with Contents: Read and write on this one repository. Kept in this tab only, never written to any file.', bkOn: '💾 Backup on your computer', bkNeed: '💾 Enable backups', bkChoose: 'Choose a backup folder', bkSaved: 'Backup written', bkNone: 'This browser cannot pick a folder. Use Export JSON.',  versions: 'Saved versions', versionsHelp: 'Every save is kept here in this browser (last 40 versions). Restore any of them; restoring is itself saved as a new version, so nothing is lost.', close: 'Close', lastSave: 'Last saved', verNo: 'Version', verRestore: 'Restore this version', verCurrent: 'Current version', verSlides: 'slides', verEmpty: 'No saved versions yet.', verRestored: 'Version restored', verBefore: 'Before opening the published version', verBeforeRestore: 'Before restoring an old version', verStart: 'First editor open', draftStale: 'The published deck changed after your last local draft. OK = open the new published version (the old draft is kept as a backup in this browser). Cancel = keep working on your old draft.', fmtParent: '⬆ Parent', fmtReset: '↺ Reset look', fmtMoveHint: 'To move: drag ✥ on the slide, or Alt + arrows', fmtSaved: 'Formatting saved', fmtNotFound: 'This element is built by code — change it in the CSS or JavaScript tab', textSaved: 'Text updated', textNotFound: 'This text repeats or is built by code — change it in the HTML or JavaScript tab',
      slideLog: 'Changes to this slide', logAdded: 'Added', logEdited: 'Edited', logRemoved: 'Removed', logNone: 'No recorded changes yet.',
      changes: 'Change log', lastChange: 'Last change', slideN: 'Slide', allSlides: 'All slides', changesOf: 'Change log', changeCount: 'changes',
      gateTitle: 'Enter the password', gateHint: 'This site is private. Enter the password to continue.', gatePass: 'Password', gateEnter: 'Enter', gateWrong: 'Wrong password',
      script: 'Presenter script', scriptTitle: 'Presenter script', scriptSlide: 'Slide', scriptSay: 'What I will say',
      scriptDocx: 'Presenter script — Word (.docx)', scriptDocxHint: 'Table: slide number, picture and the points from the speaker notes',
      scriptPrint: 'Presenter script — print / PDF', scriptPrintHint: 'The same table on a page ready to print or save as PDF', popupBlocked: 'The browser blocked the page — allow pop-ups for this site',
      download: 'Download', dlPdf: 'PDF', dlPdfHint: 'PDF file — one page per slide', dlPptx: 'PowerPoint (.pptx)', dlPptxHint: 'Opens in PowerPoint and Keynote, with speaker notes',
      dlGoogle: 'Google Slides', dlGoogleHint: 'Uploaded to Google Drive and converted to Google Slides', dlGoogleHintFile: 'A .pptx ready to open in Google Slides',
      dlPrint: 'Print / save PDF from the browser', dlPrintHint: 'Real, selectable text', dlHtmlHint: 'One HTML file that works offline',
      dlWorking: 'Preparing the file…', dlSlide: 'Slide', dlBuilding: 'Building the file…', dlUploading: 'Uploading to Google Drive…', dlDone: 'Downloaded',
      dlGoogleDone: 'Ready in Google Slides', dlOpenGoogle: 'Open Google Slides', dlFailed: 'Could not prepare the file',
      dlGoogleSteps: 'In Google Slides: File → Open → Upload, then pick the downloaded .pptx.',
      pdf: 'Export PDF', offline: 'Download offline copy', review: 'Review notes', copyLink: 'Copy slide link',
      copied: 'Link copied', building: 'Preparing file…', close: 'Close', loading: 'Loading…',
      notFound: 'Presentation not found.', draftBadge: 'Local draft', help: 'Shortcuts',
      keys: '← → navigate · Esc overview · F full screen · S presenter mode · T contents · ? help',
      langSwitch: 'العربية', docs: 'How to add a presentation',
      settings: 'Deck settings', importJson: 'Import JSON', exportJson: 'Export JSON', publish: 'Publish to GitHub', present: 'Present',
      slidesTitle: 'Slides', add: 'Slide', duplicate: 'Duplicate', moveUp: 'Up', moveDown: 'Down', 'delete': 'Delete', content: 'Content',
      apply: 'Apply', chooseTemplate: 'Choose a slide template', cancel: 'Cancel', fTitle: 'Title', fDesc: 'Description', fSubject: 'Subject',
      fCategory: 'Category', fLang: 'Language & direction', fTheme: 'Theme', fTransition: 'Transition', fFooter: 'Slide footer', discard: 'Discard local draft',
      save: 'Save', saved: 'Saved locally', confirmDelete: 'Delete this slide?', confirmDiscard: 'Discard the local draft and go back to the published version?',
      template: 'Template', tone: 'Section colour', slideId: 'Slide id (for links)', notes: 'Speaker notes', flags: 'Review notes',
      invalidJson: 'Invalid JSON', imported: 'Imported', draft: 'Local draft', published: 'Published version',
      uploadImg: 'Upload image', addItem: 'Add item', remove: 'Remove', transitionSlide: 'Slide transition', defaultOpt: 'Default',
      addHtmlFile: 'Add HTML file', rerun: 'Re-run', slideInfo: 'Slide info', fSlideTitle: 'Slide title (for contents)',
      fHead: 'Shared deck template: CSS/JS/HTML added to every slide (inside <head>)',
      hintHtml: 'Write the slide HTML (1280×720 canvas), or paste a complete HTML page starting with <!DOCTYPE html>. Images: img/file-name inside the deck folder.',
      hintCss: 'CSS for this slide. Available: var(--ink) var(--bg) var(--card) var(--slate) var(--brass) var(--olive) var(--night) var(--gold) var(--font).',
      hintJs: 'JavaScript that runs after the slide loads, in a sandbox (calculators, charts, interaction). Ctrl+Enter re-runs.',
      newSlug: 'new-deck', bigImage: 'Large image; better to put it in the deck img folder on GitHub.'
    }
  };
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var lang = store('slides.uiLang') || ((navigator.language || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar');
  g.Slidesi18n = {
    get lang() { return lang; },
    set: function (l) { lang = l === 'en' ? 'en' : 'ar'; store('slides.uiLang', lang); },
    t: function (k) { return (S[lang] && S[lang][k]) || S.en[k] || k; },
    dir: function () { return lang === 'ar' ? 'rtl' : 'ltr'; },
    store: store
  };
})(window);
