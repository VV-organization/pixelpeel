from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    for (w, h) in [(1440, 900), (390, 844), (320, 660), (375, 812), (768, 1024), (844, 390), (1024, 768), (1150, 810), (1252, 810), (1920, 1080)]:
        errors = []
        pg = b.new_page(viewport=dict(width=w, height=h), has_touch=w < 850, is_mobile=w < 850, reduced_motion='reduce' if w not in [1440, 390] else 'no-preference')
        pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto((Path(__file__).resolve().parents[1] / 'dist/index.html').as_uri(), wait_until='networkidle')

        def check():
            return pg.evaluate("[document.documentElement.scrollWidth, ...Array.from(document.querySelectorAll('body,nav,.card,.fund,dialog[open],.toast')).filter(el=>!el.classList.contains('tabs')&&el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth-el.clientWidth])]")

        def loc(s):
            return pg.locator(s).first

        def click(s):
            a = loc(s)
            if w < 850:
                a.tap()
            else:
                a.click()

        def key(s):
            a = loc(s)
            a.focus()
            a.press('Enter')

        def txt(s):
            return loc(s).inner_text().strip()

        def esc():
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(120)
        assert check() == [w], check()
        assert not errors, errors
        assert pg.locator('#console, #console-switch, .boot').count() == 0
        for selector in ('main', '#targets', '.dock', '#catalog'):
            box = loc(selector).bounding_box()
            assert abs(box['x'] + box['width']/2 - w/2) <= 1, (selector, box)
        assert loc('#targets').bounding_box()['width'] == w
        if w not in (1440, 390, 320, 375, 1024):
            assert pg.evaluate("document.querySelector('video').paused")
            pg.close()
            continue
        # The city marker, its hover preview, quick view and cart must share one item.
        pg.wait_for_timeout(550 if w in [390, 1440] else 0)
        pins = pg.locator('.pin:visible').all()
        assert len(pins) == (3 if w < 500 else 6)
        names = ['Demonic Deer Skull', 'Popstar Nailgun', 'The Shooting Star',
                 'Pumpkin Hammer', 'The Bread Bite', 'Abyss SAP']
        for pin, name in zip(pins, names):
            assert pin.locator('.pin-label').text_content() == name
            assert pin.locator('.peek-top span').first.text_content() in ('Rust', 'TF2')
            assert pin.locator('.peek img').get_attribute('src') == 'skins/' + pin.get_attribute('data-id') + '.webp'
            if w < 500:
                pin.tap()
            else:
                pg.mouse.move(8, 185)
                pin.hover()
            peek = pin.locator('.peek')
            peek.wait_for(state='visible')
            assert pg.locator('.pin.shown').count() == 1
            assert peek.locator('img').evaluate('node=>node.naturalWidth>0')
            assert not pg.locator('dialog').is_visible()
            pg.keyboard.press('Escape')
            peek.wait_for(state='hidden')
        if w < 500:
            click('.pin')
            click('.pin.shown .peek-bottom')
        else:
            pg.mouse.move(5, 220)
            pg.keyboard.press('Tab')
            loc('.pin').focus()
            loc('.pin.shown .peek').wait_for(state='visible')
            key('.pin')
        assert 'Demonic Deer Skull' in txt('#title')
        click('dialog .buy')
        click('dialog .toast a')
        assert 'Demonic Deer Skull' in txt('.line')
        click('dialog .line button')
        esc()
        pg.mouse.move(8, 185)
        if w < 500:
            click('.mobile-menu')
            click('dialog a[href="catalog.html"]')
            pg.wait_for_url('**/catalog.html')
            assert pg.locator('#cards .card').count() == 116
            click('.card .art')
        else:
            key('.card .art')
        assert 'Popstar Nailgun' in txt('#title')
        click('.visual .heart')
        if w < 500:
            click('dialog .buy')
        else:
            key('dialog .buy')
        assert txt('dialog .buy') == 'Перейти в корзину'
        assert pg.locator('dialog .toast').is_visible()
        print('added', check())
        click('dialog .toast a')
        assert pg.locator('dialog .line').count() == 1 and 'Popstar Nailgun' in txt('.line')
        assert 'Баланс Peels' in txt('dialog') and 'Банковская' not in txt('dialog')
        esc()
        pg.reload(wait_until='networkidle')
        assert txt('#cards .buy') == 'Перейти в корзину'
        click('#cards .buy')
        assert pg.locator('dialog .line').count() == 1
        click('[data-action=deficit]')
        print('payment', txt('dialog .due'), check())
        click('dialog .fund .buy')
        click('#confirm')
        assert loc('#checkout').is_visible()
        pg.locator('#checkout input').fill('https://invalid.example')
        click('#checkout .buy')
        assert txt('#checkout .error')
        pg.locator('#checkout input').fill('https://steamcommunity.com/tradeoffer/new/?partner=123456&token=abcdef12')
        click('#checkout .buy')
        assert txt('#title') == 'Заказ оформлен'
        click('dialog [data-action=account]')
        assert 'Popstar Nailgun' in txt('dialog') and txt('#count') == '0'
        esc()
        click('#cards .buy')
        assert loc('body>.toast').is_visible()
        click('.toast [data-action=dismiss]')
        click('#cards .name')
        assert 'Перейти в корзину' in txt('.preview')
        click('.preview .buy')
        click('.line button')
        assert 'пуста' in txt('dialog')
        esc()
        click('#cards .name')
        click('.preview .buy')
        click('.toast a')
        click('.line button')
        esc()
        click('#games [data-game=Rust]')
        assert 'Rust' in txt('#cards .meta')
        click('#games [data-game=TF2]')
        assert 'TF2' in txt('#cards .meta')
        click('#filters')
        click('[data-action=reset]')
        loc('#query').fill('asdfgh')
        assert 'Таких' in txt('#cards')
        click('#cards button')
        if w < 500:
            click('.catalog-back')
            pg.wait_for_url('**/index.html#home')
        click('#more button')
        assert pg.locator('#cards .card').count() == 20
        click('[data-float="1"]')
        assert 'Tiger Tooth' in txt('#float-view')
        assert loc('[data-float="1"]').get_attribute('aria-pressed') == 'true'
        assert loc('.specimen img').get_attribute('src') == loc('[data-float="1"] img').get_attribute('src')
        assert loc('.float-fx').get_attribute('aria-hidden') == 'true'
        assert txt('.digits') in txt('.float-fx')
        assert loc('.sweep').evaluate("el => getComputedStyle(el).animationName") == (
            'float-sweep' if w in (1440, 390) else 'none')
        click('#float-view .buy')
        click('.toast a')
        assert 'Tiger Tooth' in txt('dialog')
        esc()
        click('#steam [data-sum="2000"]')
        loc('#steam input[name=steamId]').fill('1001')
        click('#steam .buy')
        assert txt('#steam .error')
        loc('#steam input[name=steamId]').fill('76561198000000000')
        click('#steam .buy')
        assert '2100' in ''.join(txt('#confirm').split())
        click('#confirm')
        esc()
        loc('#calculator input').fill('125,50')
        assert '200,8' in txt('#calculator .due')
        click('summary')
        assert loc('details p').is_visible()
        assert not errors, errors
        assert check() == [w], check()
        print('ok', w)
        pg.close()
    b.close()
