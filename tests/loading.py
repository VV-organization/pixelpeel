"""Run with python3 tests/loading.py after npm run build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / 'dist/index.html').as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for width, height in [(1440, 900), (390, 844), (320, 660)]:
        mobile = width < 850
        page = browser.new_page(viewport=dict(width=width, height=height),
                                is_mobile=mobile, has_touch=mobile)
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        cover = page.locator('#splash')
        page.goto(url, wait_until='domcontentloaded')
        assert cover.is_visible()
        box = page.locator('.splash-logo').bounding_box()
        assert box['width'] < width
        assert abs(box['x'] + box['width'] / 2 - width / 2) < 1
        assert abs(box['y'] + box['height'] / 2 - height / 2) < 1
        page.wait_for_selector('.city-veil', state='attached')
        cover.wait_for(state='detached')
        assert page.locator('.intro .cta').is_visible()

        page.reload(wait_until='domcontentloaded')
        assert cover.is_visible()
        if mobile:
            page.touchscreen.tap(width // 2, height // 2)
        else:
            page.keyboard.press('Tab')
            assert page.locator('.skip').evaluate('el => el === document.activeElement')
        assert not cover.is_visible()
        assert not page.locator('dialog').is_visible()
        page.locator('.intro .cta').click()
        page.wait_for_url('**/catalog.html')
        assert page.locator('#cards .card').count() == 116
        assert not cover.count()

        page.goto(url + '?direct#cart', wait_until='domcontentloaded')
        assert not cover.count() and page.locator('dialog').is_visible()
        page.emulate_media(reduced_motion='reduce')
        page.goto(url, wait_until='domcontentloaded')
        assert not cover.count() and not page.locator('.city-veil').count()
        assert not errors, errors
        print('loading ok', width)
        page.close()
    browser.close()
