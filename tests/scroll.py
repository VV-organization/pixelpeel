"""Check scroll entrances after npm run build with Playwright and Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for width, height in [(1440, 900), (390, 844), (844, 390)]:
        mobile = width < 850
        page = browser.new_page(viewport=dict(width=width, height=height),
                                is_mobile=mobile, has_touch=mobile)
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url, wait_until='networkidle')
        page.locator('#splash').wait_for(state='detached')

        # Jump past the store. Returning to it should still show the first reveal.
        if mobile:
            page.locator('.mobile-menu').tap()
            page.locator('dialog a[href="#faq"]').tap()
        else:
            page.locator('.links a[href="#faq"]').click()
        page.wait_for_function("document.querySelector('#faq').getBoundingClientRect().top < 105")
        page.wait_for_timeout(350)
        for s in ('#catalog h2', '.frame h2', '#steam .tile-word', '#calculator .tile-word'):
            assert page.locator(s).evaluate("el=>el.classList.contains('awaiting-entry')"), (width, s)

        # Both edges must retrace the same motion even on an immediate reversal.
        def band_at(edge, fraction):
            return page.evaluate("""async ([edge,fraction])=>{
                const faq=document.querySelector('#faq')
                const band=faq.querySelector('.faq-'+edge)
                const bar=band.querySelector('i:nth-child('+(edge==='top'?2:13)+')')
                scrollTo({top:scrollY+faq.getBoundingClientRect()[edge]-innerHeight*fraction,
                    behavior:'instant'})
                await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
                return bar.getBoundingClientRect().height
            }""", [edge, fraction])

        for edge, start, end in [('top', .42, .16), ('bottom', .99, .82)]:
            short = band_at(edge, start)
            long = band_at(edge, end)
            assert long > short + 12, (width, edge, short, long)
            assert abs(band_at(edge, start) - short) < 2, (width, edge)
        band_at('top', -.08)
        assert abs(page.locator('.faq-top').bounding_box()['y'] -
                   page.locator('.tabs').evaluate('el=>el.offsetHeight')) < 2
        page.locator('#faq summary').last.evaluate('el=>el.click()')
        band_at('bottom', .85)
        assert page.evaluate("""()=>Math.abs(document.querySelector('.faq-bottom').getBoundingClientRect().bottom -
            document.querySelector('footer').getBoundingClientRect().top)<1""")
        page.locator('#faq summary').last.evaluate('el=>el.click()')

        # A sliver is not enough. The two ends of the Float frame must enter separately.
        page.locator('.frame h2').evaluate("""el => scrollTo({
          top:scrollY + el.getBoundingClientRect().top - innerHeight + 3, behavior:'instant'
        })""")
        page.wait_for_timeout(300)
        assert page.locator('.frame h2.awaiting-entry').count()
        page.locator('.frame h2').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_function("document.querySelector('.frame h2').getAnimations().length>0")
        assert page.locator('.frame > i.awaiting-entry').count() == 2
        page.locator('#float-list').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_function("!document.querySelector('.frame > i:nth-child(n+3).awaiting-entry')")

        def enter(selector):
            page.locator(selector).first.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_function("""s=>document.querySelector(s).getAnimations({subtree:true})
                .some(a=>a.playState==='running')""", arg=selector)

        for target in ('#steam .tile-word', '#calculator .tile-word', '#faq details', '.footer-pixels'):
            enter(target)

        # Catalog, a newly inserted row, and a return from Float.
        enter('#catalog h2')
        enter('#cards .card')
        first = page.locator('#cards .card').first.element_handle()
        more = page.locator('#more button')
        more.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(750)
        if mobile:
            more.tap()
        else:
            more.click()
        assert first.evaluate("el=>el===document.querySelector('#cards .card')")
        assert not page.locator('.art:focus').count()
        assert page.locator('#cards .card').count() == 20
        enter('#cards .card:nth-child(9)')
        assert 'The Bread Bite' in page.locator('#cards .card:nth-child(9)').inner_text()
        enter('.specimen')
        page.wait_for_function("document.querySelector('.readout code').textContent!==document.querySelector('.digits').textContent")
        page.locator('#float-list').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        for index in (1, 2, 0):
            button = page.locator(f'[data-float="{index}"]')
            if mobile:
                button.tap()
            else:
                button.click()
            assert button.get_attribute('aria-pressed') == 'true'
            assert page.locator('.specimen img').first.get_attribute('src') == button.locator('img').get_attribute('src')
        page.wait_for_timeout(850)
        assert page.locator('.readout code').text_content() == page.locator('.digits').text_content()
        assert not page.locator('.outgoing').count()
        enter('#cards .card')
        page.locator('#games [data-game=Rust]').click()
        assert 'Rust' in page.locator('#cards .card').first.inner_text()
        page.locator('#games [data-game=""]').click()
        enter('#cards .card:nth-child(8)')

        # Keyboard navigation keeps a visible non-rectangular focus cue.
        more.focus()
        page.keyboard.press('Enter')
        art = page.locator('#cards .card:nth-child(9) .art')
        assert art.evaluate("el=>el===document.activeElement && getComputedStyle(el).outlineStyle==='none'")
        assert art.locator('img').evaluate("el=>getComputedStyle(el).filter.includes('drop-shadow')")
        page.keyboard.press('Enter')
        assert 'The Bread Bite' in page.locator('dialog h2').inner_text()
        page.keyboard.press('Escape')
        page.keyboard.press('Tab')
        assert page.locator('.name:focus').evaluate("el=>getComputedStyle(el).textDecorationLine==='underline'")

        # Disable motion, then visit previously unseen controls and check their actual styles.
        page.evaluate("document.querySelector('#pause').click()")
        for mode, target in [('paused', '#catalog .search'), ('reduce', '#calculator .tile-word')]:
            if mode == 'reduce':
                page.emulate_media(reduced_motion='reduce')
            assert band_at('top', .42) == band_at('top', .16)
            assert band_at('bottom', .99) == band_at('bottom', .82)
            page.locator(target).evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_timeout(300)
            assert page.locator(target).evaluate("""el=>getComputedStyle(el).opacity==='1' &&
                !el.getAnimations({subtree:true}).length""")
        assert not errors, errors
        print('scroll ok', width, height)
        page.close()
    browser.close()
