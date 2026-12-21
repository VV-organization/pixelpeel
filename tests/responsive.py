"""Exercise responsive placement, touch scrolling and modal layout after the build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()


def swipe_strip(page):
    strip = page.locator('#float-list')
    strip.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    box = strip.bounding_box()
    y = box['y'] + box['height'] / 2
    x = box['x'] + box['width'] * .85
    session = page.context.new_cdp_session(page)
    for step in range(12):
        session.send('Input.dispatchTouchEvent', {
            'type': 'touchStart' if not step else 'touchMove',
            'touchPoints': [{'x': x - step * box['width'] * .055, 'y': y}]
        })
        page.wait_for_timeout(22)
    session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    session.detach()
    page.wait_for_function("document.querySelector('#float-list').scrollLeft > 40")
    page.wait_for_timeout(550)
    target = strip.evaluate("""el=>{
        const {left,right} = el.getBoundingClientRect()
        return [...el.children].filter(button=>{
            const b=button.getBoundingClientRect()
            return b.left>=left && b.right<=right
        }).at(-1).dataset.float
    }""")
    active = page.locator(f'[data-float="{target}"]')
    active.tap()
    assert active.get_attribute('aria-pressed') == 'true'
    assert active.locator('img').get_attribute('src') == page.locator('.specimen img').first.get_attribute('src')


with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    page = browser.new_page(is_mobile=True, has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(3500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, wait_until='networkidle')
    for w, h in [(320, 568), (390, 844), (568, 320), (844, 390), (932, 430), (768, 1024), (1024, 768)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.evaluate('scrollTo(0,0)')
        page.wait_for_timeout(80)
        issues = page.evaluate("""()=>{
            const items = [...document.querySelectorAll('.pin-label,.intro p,.intro .cta,h1,#pause,.dock')]
                .filter(el=>el.clientWidth).map(el=>el.getBoundingClientRect())
            return items.filter((a,i)=>a.left<0 || a.right>innerWidth+1 || a.bottom>innerHeight+1 ||
                items.slice(i+1).some(b=>a.top<b.bottom && a.bottom>b.top && a.left<b.right && a.right>b.left))
        }""")
        assert not issues, (w, issues)
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        if w in [390, 932]:
            swipe_strip(page)
        page.locator('#cards .art').nth(1).tap()
        page.locator('dialog .buy').first.tap()
        toast = page.locator('dialog .toast')
        box = toast.bounding_box()
        assert box['y'] + box['height'] <= h and box['y'] >= 0, (w, box)
        assert page.locator('dialog .content').evaluate('el=>el.clientHeight>90')
        toast.locator('a').tap()
        assert 'Warhawk' in page.locator('.line').inner_text()
        page.locator('.line button').tap()
        page.keyboard.press('Escape')
        print('touch ok', w, h)

    page.set_viewport_size(dict(width=390, height=844))
    page.evaluate("""()=>{
        for(let i=0;i<3;i++)document.querySelector('#more button').click()
        for(const button of [...document.querySelectorAll('#cards button.buy')].slice(0,20))button.click()
    }""")
    page.locator('.dock .cart').tap()
    page.locator('.line button').nth(10).evaluate("el=>el.scrollIntoView({block:'center'})")
    before = page.locator('dialog .content').evaluate('el=>el.scrollTop')
    page.locator('.line button').nth(10).tap()
    assert page.locator('.line').count() == 19
    assert before > 0 and page.locator('dialog .content').evaluate('el=>el.scrollTop') == before
    page.set_viewport_size(dict(width=844, height=390))
    assert page.locator('dialog .content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    assert not errors, errors
    print('cart scroll and rotation ok')
    browser.close()
