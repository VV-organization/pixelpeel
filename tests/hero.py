"""Check real idle previews, takeover and motion controls after npm run build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()


def preview(page):
    pin = page.locator('.pin.previewing')
    pin.wait_for(state='visible', timeout=8000)
    page.wait_for_timeout(300)
    assert page.locator('.pin.shown').count() == 1
    assert pin.locator('.peek').evaluate("""el=>{
        const a=el.getBoundingClientRect()
        return a.left>=0 && a.right<=innerWidth && a.top>=0 && a.bottom<=innerHeight &&
          [...document.querySelectorAll('.intro,h1,.dock,#pause')].every(node=>{
            const b=node.getBoundingClientRect()
            return a.bottom<=b.top || a.top>=b.bottom || a.right<=b.left || a.left>=b.right
          })
    }""")
    return pin.get_attribute('data-id')


with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for w,h in [(1440,900),(390,844)]:
        touch = w < 500
        page = browser.new_page(viewport=dict(width=w,height=h), has_touch=touch,
                                is_mobile=touch, reduced_motion='no-preference')
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.set_default_timeout(5000)
        page.goto(url, wait_until='networkidle')
        first = preview(page)
        page.locator('.pin.shown').wait_for(state='detached')
        second = preview(page)
        assert first != second
        pin = page.locator(f'.pin[data-id="{second}"]')
        if touch:
            pin.locator('.pin-label').tap()
        else:
            pin.locator('.peek').hover()
        page.wait_for_timeout(3500)
        assert pin.locator('.peek').is_visible() and not page.locator('.previewing').count()
        name = pin.locator('.pin-label').text_content()
        if touch:
            pin.locator('.peek').tap()
        else:
            pin.locator('.peek').click()
        assert page.locator('dialog #title').text_content() == name
        assert not page.locator('.pin.shown').count()
        page.keyboard.press('Escape')
        # Locator.click can scroll the bottom control to the viewport center.
        # Use its visible position so pausing doesn't also scroll out of the hero.
        box = page.locator('#pause').bounding_box()
        toggle = page.touchscreen.tap if touch else page.mouse.click
        center = (box['x'] + box['width']/2, box['y'] + box['height']/2)
        toggle(*center)
        page.wait_for_timeout(3400)
        assert page.locator('body.paused').count() and page.evaluate('scrollY') == 0
        assert not page.locator('.previewing').count()
        toggle(*center)
        preview(page)
        page.evaluate("scrollTo({top:innerHeight,behavior:'instant'})")
        page.wait_for_timeout(3400)
        assert not page.locator('.pin.shown').count()
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        preview(page)
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(3400)
        assert not page.locator('.pin.shown').count()
        assert not errors, errors
        print('Idle previews, takeover, pause and reduced motion OK',w)
        page.close()
    browser.close()
