"""Slides end-to-end checks (Playwright, Python).

    python3 -m http.server 8787   # in the repo root
    python3 tests/e2e.py [base_url] [--chrome /path/to/chrome] [--shots dir]

Checks every deck renders, navigation, RTL/LTR, contents panel, direct slide links,
editor operations + local drafts, PDF export (one page per slide), the offline
export opened from disk with networking blocked, and mobile layouts.
"""
import asyncio, json, os, sys, tempfile
from playwright.async_api import async_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8787/').rstrip('/') + '/'
CHROME = sys.argv[sys.argv.index('--chrome') + 1] if '--chrome' in sys.argv else os.environ.get('CHROME')
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
results = []


def ok(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('PASS ' if cond else 'FAIL ') + name + (f'  — {detail}' if detail else ''))


async def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await page.screenshot(path=os.path.join(SHOTS, name + '.png'))


async def wait_ready(page):
    await page.wait_for_function('document.body.dataset.ready === "1"', timeout=15000)


async def main():
    async with async_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if CHROME:
            kw['executable_path'] = CHROME
        browser = await p.chromium.launch(**kw)
        ctx = await browser.new_context(viewport={'width': 1440, 'height': 810}, accept_downloads=True)
        page = await ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        # ---------- library ----------
        await page.goto(BASE + 'index.html')
        await page.wait_for_selector('.deck-card')
        reg = json.loads(await (await page.request.get(BASE + 'decks/registry.json')).text())
        n_cards = await page.locator('.deck-card').count()
        ok('library lists every registry deck', n_cards == len(reg['decks']), f'{n_cards} cards')
        counts = await page.locator('.deck-count').all_inner_texts()
        ok('library shows slide counts', all(c.strip()[0].isdigit() for c in counts), ', '.join(counts))
        await page.fill('#q', 'zzzz-no-match')
        ok('library search filters', await page.locator('.deck-card').count() == 0)
        await page.fill('#q', '')
        await page.click('#lang-switch')
        ok('library UI language toggles', (await page.get_attribute('html', 'dir')) in ('rtl', 'ltr'))
        await shot(page, '01-library')

        # ---------- every deck renders ----------
        for d in reg['decks']:
            await page.goto(BASE + f"decks/{d['slug']}/")
            await wait_ready(page)
            total = await page.evaluate('SlidesReveal.getTotalSlides()')
            ok(f"{d['slug']}: all slides rendered", total == d['slides'], f'{total}/{d["slides"]}')
            frames = await page.locator('.reveal .slides section > iframe.slide-frame').count()
            ok(f"{d['slug']}: every slide is a sandboxed HTML frame", frames == total)
            sandbox = await page.get_attribute('.reveal .slide-frame', 'sandbox')
            ok(f"{d['slug']}: slides cannot reach the site (no allow-same-origin)", 'allow-scripts' in sandbox and 'allow-same-origin' not in sandbox)
            rtl = await page.evaluate('SlidesReveal.getConfig().rtl')
            ok(f"{d['slug']}: direction {d['dir']}", rtl == (d['dir'] == 'rtl'))

        # ---------- JavaScript inside a slide ----------
        await page.goto(BASE + 'decks/html-demo/#/calculator'); await page.reload(); await wait_ready(page)
        fr = page.frame_locator('#calculator iframe')
        await fr.locator('#base').fill('2000'); await fr.locator('#pct').fill('10')
        out = await fr.locator('#out').inner_text()
        ok('slide JavaScript runs (calculator computes)', out.strip() in ('٢٠٠', '200'), out)
        await shot(page, '02-calculator')
        await fr.locator('h2').click()
        await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(400)
        ok('keys pressed inside a slide still navigate', await page.evaluate('SlidesReveal.getCurrentSlide().id') == 'chart')

        # ---------- navigation ----------
        await page.goto(BASE + 'decks/html-demo/'); await page.reload()
        await wait_ready(page)
        await page.keyboard.press('ArrowLeft')  # RTL: left = next
        await page.wait_for_timeout(300)
        ok('keyboard navigation (RTL next = ←)', await page.evaluate('SlidesReveal.getIndices().h') == 1)
        await page.goto(BASE + 'decks/html-demo/#/chart')
        await page.reload(); await wait_ready(page)
        cur = await page.evaluate('SlidesReveal.getCurrentSlide().id')
        ok('direct slide link (#/slide-id)', cur == 'chart', cur)
        await page.keyboard.press('t')
        await page.wait_for_selector('.toc-panel.open')
        n_toc = await page.locator('.toc-list > li').count()
        ok('contents panel with thumbnails', n_toc == await page.evaluate('SlidesReveal.getTotalSlides()'), f'{n_toc} entries')
        await page.locator('.toc-list > li').nth(0).click()
        await page.wait_for_timeout(300)
        ok('contents panel jumps to slide', await page.evaluate('SlidesReveal.getIndices().h') == 0)
        await shot(page, '03-contents-panel')
        await page.keyboard.press('t')
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(500)
        ok('overview mode', await page.evaluate('SlidesReveal.isOverview()'))
        await page.keyboard.press('Escape')
        ok('speaker notes plugin loaded (S = presenter mode)', await page.evaluate("!!SlidesReveal.getPlugin('notes')"))

        # ---------- touch / mobile ----------
        for name, vp in [('phone', {'width': 390, 'height': 844}), ('tablet', {'width': 820, 'height': 1180}), ('phone-landscape', {'width': 844, 'height': 390})]:
            m = await browser.new_context(viewport=vp, has_touch=True, is_mobile=vp['width'] < 800)
            mp = await m.new_page()
            await mp.goto(BASE + 'decks/html-demo/#/calculator'); await wait_ready(mp)
            box = await mp.evaluate("(() => { const r = document.querySelector('.reveal .slides').getBoundingClientRect(); return [r.width, r.height] })()")
            ok(f'{name}: slide fits viewport', box[0] <= vp['width'] + 1, f'{box[0]:.0f}×{box[1]:.0f}')
            await mp.screenshot(path=os.path.join(SHOTS, f'04-{name}.png')) if SHOTS else None
            await mp.goto(BASE + 'index.html'); await mp.wait_for_selector('.deck-card')
            sw = await mp.evaluate('document.documentElement.scrollWidth')
            ok(f'{name}: library has no horizontal scroll', sw <= vp['width'] + 1, f'{sw}px')
            await mp.screenshot(path=os.path.join(SHOTS, f'05-library-{name}.png')) if SHOTS else None
            await m.close()

        # ---------- PDF export ----------
        pp = await ctx.new_page()
        await pp.goto(BASE + 'decks/html-demo/?print-pdf'); await wait_ready(pp)
        await pp.wait_for_timeout(800)
        pdf_path = os.path.join(tempfile.gettempdir(), 'slides-test.pdf')
        await pp.pdf(path=pdf_path, prefer_css_page_size=True, print_background=True)
        pages = open(pdf_path, 'rb').read().count(b'/Type /Page') - open(pdf_path, 'rb').read().count(b'/Type /Pages')
        total = await pp.evaluate('SlidesReveal.getTotalSlides()')
        ok('PDF export: one page per slide', pages == total, f'{pages} pages / {total} slides')
        await pp.close()

        # ---------- offline export ----------
        await page.goto(BASE + 'decks/html-demo/'); await wait_ready(page)
        async with page.expect_download() as dl:
            await page.locator('.player-bar').evaluate('b => b.classList.add("show")')
            await page.locator('.tb-btn').nth(7).click()
        d = await dl.value
        off = os.path.join(tempfile.gettempdir(), d.suggested_filename)
        await d.save_as(off)
        size = os.path.getsize(off)
        ok('offline export downloads one HTML file', off.endswith('.html') and size > 100000, f'{size // 1024} KB')
        oc = await browser.new_context(offline=True, viewport={'width': 1280, 'height': 720})
        op = await oc.new_page()
        failed = []
        op.on('requestfailed', lambda r: failed.append(r.url))
        await op.goto('file://' + off); await wait_ready(op)
        ot = await op.evaluate('SlidesReveal.getTotalSlides()')
        ok('offline file opens with no network', ot == 4, f'{ot} slides')
        await op.evaluate("SlidesReveal.slide(1)"); await op.wait_for_timeout(500)
        ofr = op.frame_locator('#calculator iframe')
        await ofr.locator('#base').fill('500'); await ofr.locator('#pct').fill('20')
        oo = await ofr.locator('#out').inner_text()
        ok('offline file: slide JavaScript still works', oo.strip() in ('١٠٠', '100'), oo)
        font_ok = await op.evaluate("document.body.innerHTML.indexOf('data:font/woff2') >= 0 || document.body.innerHTML.indexOf('data:application/octet-stream') >= 0 || JSON.stringify(window.__SLIDES_FONTS__ || {}).length > 50000")
        ok('offline file has the Arabic font embedded', font_ok)
        ok('offline file made no network requests', not [u for u in failed if not u.startswith('data:')], ', '.join(failed[:3]))
        await op.wait_for_timeout(300)
        if SHOTS: await op.screenshot(path=os.path.join(SHOTS, '06-offline-file.png'))
        await oc.close()

        # ---------- editor ----------
        ep = await ctx.new_page()
        ep.on('dialog', lambda dlg: asyncio.ensure_future(dlg.accept()))
        await ep.goto(BASE + 'editor.html?deck=html-demo')
        await ep.wait_for_selector('.ed-slides > li')
        n0 = await ep.locator('.ed-slides > li').count()
        await ep.click('#add'); await ep.wait_for_timeout(200)
        ok('editor: add slide', await ep.locator('.ed-slides > li').count() == n0 + 1)
        await ep.click('#dup'); await ep.wait_for_timeout(150)
        ok('editor: duplicate slide', await ep.locator('.ed-slides > li').count() == n0 + 2)
        await ep.click('#del'); await ep.wait_for_timeout(150)
        ok('editor: delete slide', await ep.locator('.ed-slides > li').count() == n0 + 1)
        await ep.locator('.ed-slides > li').nth(3).click()
        await ep.click('#up'); await ep.wait_for_timeout(150)
        ok('editor: rearrange (move up)', await ep.evaluate("document.querySelector('.ed-slides > li.active').dataset.i") == '2')
        src = ep.locator('.ed-slides > li').nth(4); dst = ep.locator('.ed-slides > li').nth(1)
        await src.drag_to(dst); await ep.wait_for_timeout(200)
        ok('editor: rearrange (drag and drop)', await ep.evaluate("document.querySelector('.ed-slides > li.active').dataset.i") == '1')
        # write HTML + JS and see it run in the preview
        await ep.locator('[data-tab=html]').click()
        await ep.fill('#code', '<main style="padding:60px"><h1 id="h">اختبار</h1><p id="r"></p></main>')
        await ep.locator('[data-tab=js]').click()
        await ep.fill('#code', "document.getElementById('r').textContent = 'نتيجة: ' + (6 * 7);")
        await ep.wait_for_timeout(900)
        pv = ep.frame_locator('#canvas iframe')
        ok('editor: HTML shows in live preview', (await pv.locator('#h').inner_text()) == 'اختبار')
        ok('editor: JavaScript runs in live preview', '42' in await pv.locator('#r').inner_text())
        draft = await ep.evaluate("localStorage.getItem('slides.draft.html-demo')")
        ok('editor: draft saved locally', bool(draft) and '6 * 7' in draft)
        await ep.reload(); await ep.wait_for_selector('.ed-slides > li')
        await ep.locator('.ed-slides > li').nth(1).click(); await ep.wait_for_timeout(400)
        ok('editor: draft survives reload', '42' in await ep.frame_locator('#canvas iframe').locator('#r').inner_text())
        # add a complete HTML file as a slide
        hf = os.path.join(tempfile.gettempdir(), 'my-slide.html')
        open(hf, 'w', encoding='utf-8').write('<!DOCTYPE html><html><head><title>Full page</title></head><body style="margin:0;background:#35596A;color:#fff"><h1 id="full">صفحة كاملة</h1><script>document.getElementById("full").dataset.ok="1"</script></body></html>')
        before = await ep.locator('.ed-slides > li').count()
        await ep.set_input_files('#html-file', hf); await ep.wait_for_timeout(700)
        ok('editor: add a complete HTML file as a slide', await ep.locator('.ed-slides > li').count() == before + 1 and (await ep.frame_locator('#canvas iframe').locator('#full').get_attribute('data-ok')) == '1')
        if SHOTS: await ep.screenshot(path=os.path.join(SHOTS, '07-editor.png'))
        async with ep.expect_download() as dl2:
            await ep.click('#export')
        jd = await dl2.value
        jp = os.path.join(tempfile.gettempdir(), jd.suggested_filename); await jd.save_as(jp)
        exported = json.load(open(jp, encoding='utf-8'))
        ok('editor: JSON export', exported['slug'] == 'html-demo' and len(exported['slides']) == before + 1)
        exported['title'] = 'Imported deck'
        json.dump(exported, open(jp, 'w', encoding='utf-8'), ensure_ascii=False)
        await ep.set_input_files('#import-file', jp); await ep.wait_for_timeout(500)
        ok('editor: JSON import', 'Imported deck' in await ep.inner_text('#deck-title'))
        async with ctx.expect_page() as newp:
            await ep.click('#present')
        pvp = await newp.value; await wait_ready(pvp)
        ok('editor: present local draft', await pvp.locator('.tb-badge').count() == 1)
        await pvp.close()
        await ep.evaluate("localStorage.removeItem('slides.draft.html-demo')")
        await ep.goto(BASE + 'editor.html?new=1'); await ep.wait_for_selector('.ed-slides > li')
        ok('editor: start a new deck', await ep.locator('.ed-slides > li').count() == 1)
        ok('no uncaught JavaScript errors', not errors, '; '.join(errors[:3]))
        await browser.close()

    failed = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(failed)}/{len(results)} checks passed')
    json.dump([{'check': n, 'pass': p, 'detail': d} for n, p, d in results], open(os.path.join(tempfile.gettempdir(), 'slides-results.json'), 'w'), ensure_ascii=False, indent=1)
    sys.exit(1 if failed else 0)

asyncio.run(main())
