"""Exercise the separate catalog and browser history after npm run build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

home = Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()
catalog = home.replace('index.html', 'catalog.html')

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for w, h in [(1440,900), (390,844), (320,568), (932,430)]:
        mobile = w < 1000
        page = browser.new_page(viewport=dict(width=w,height=h), has_touch=mobile,
                                is_mobile=mobile, reduced_motion='reduce')
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def follow(selector):
            target = page.locator(selector).first
            if mobile:
                target.tap()
            else:
                target.focus()
                target.press('Enter')

        def check_catalog():
            page.wait_for_url(catalog)
            page.wait_for_load_state('load')
            assert page.locator('#home, #float, #more button, video').count() == 0
            assert page.locator('#cards .card').count() == 116
            assert page.locator('h1').inner_text() == 'Каталог скинов'
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth')

        page.goto(home)
        assert page.locator('#cards .card').count() == 8
        follow('.intro .cta')
        check_catalog()
        page.locator('#query').fill('Popstar')
        assert page.locator('#cards .card').count() == 1
        follow('#cards .heart')
        follow('#cards .buy')
        follow('.toast a')
        assert 'Popstar Nailgun' in page.locator('dialog .line').inner_text()
        follow('dialog a[href="catalog.html"]')
        assert not page.locator('dialog').is_visible()
        assert page.locator('#query').input_value() == 'Popstar'
        page.go_back()
        page.wait_for_url(home)
        assert page.locator('#cards .buy').first.inner_text() == 'Перейти в корзину'
        assert page.locator('#cards .heart').first.get_attribute('aria-pressed') == 'true'
        if mobile:
            follow('.mobile-menu')
            follow('dialog a[href="catalog.html"]')
        else:
            follow('.links a[href="catalog.html"]')
        check_catalog()
        assert page.locator('#count').inner_text() == '1'
        follow('#games [data-game=Rust]')
        assert 0 < page.locator('#cards .card').count() < 116
        follow('#filters')
        follow('#filter-options button')
        check_catalog()
        follow('.catalog-back')
        page.wait_for_url(home + '#home')
        if not mobile:
            follow('.tabs a[href="catalog.html"]')
            check_catalog()
            follow('.links a[href="index.html#faq"]')
            page.wait_for_url(home + '#faq')
            assert page.locator('#faq').evaluate('el=>el.getBoundingClientRect().top < innerHeight')
        assert not errors, errors
        print('Catalog navigation OK', w)
        page.close()
    browser.close()
