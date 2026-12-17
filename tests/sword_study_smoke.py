"""BROWSER_EXECUTABLE=/usr/bin/chromium python tests/sword_study_smoke.py"""

import os
from functools import partial
from threading import Thread
from time import monotonic

from playwright.sync_api import expect, sync_playwright

from browser_smoke import ROOT, BrowserTestServer, QuietHandler, OBSERVE_CANVAS, ready
from sword_aim_smoke import SWORD_ARTS, button, center, touch_session


STORAGE = 'luyen-kiem:skills:v1:thanh-van'


def study(page, url, touch):
    def activate(button):
        button.tap() if touch else button.click()

    dialog = page.locator('#feature-dialog')
    panel = dialog.locator('[data-hud-panel="skills"]')
    shortcut = page.locator('#hud-shortcuts [data-hud-page="skills"]')
    passive_tab = panel.locator('[data-skill-kind="passive"]')
    passive = panel.locator('[data-skill-entry="dan-khi-quy-kiem"]')
    learn = panel.locator('[data-skills-action="learn"]')
    assign = panel.locator('[data-skills-action="assign"]')
    first = panel.locator('[data-passive-slot="1"]')
    third = panel.locator('[data-passive-slot="3"]')
    presets = panel.locator('[data-skill-loadout]')

    book = panel.locator('[data-skills-page="book"]')
    build = panel.locator('[data-skills-page="build"]')

    def open_book():
        ready(page, 'khe-truc', timeout=30000)
        expect(page.locator('#map-transition')).to_be_hidden(timeout=15000)
        activate(shortcut)
        expect(panel).to_be_visible()
        expect(panel.locator('[data-tree-grid] [data-tree-node]')).to_have_count(22)
        expect(panel.locator('.skills-tree-scroll')).to_be_visible()
        expect(panel.locator('.skills-stage')).to_be_hidden()
        expect(panel.locator('.skills-hotbar')).to_be_hidden()
        activate(panel.locator('[data-tree-node="van-kiem-quy-tong"]'))
        expect(panel.locator('path.on-route')).to_have_count(2)
        expect(panel.locator('.skills-spark.is-gold')).to_have_count(2)
        page.emulate_media(reduced_motion='reduce')
        expect(panel.locator('.skills-spark:visible')).to_have_count(0)
        expect(panel.locator('path.on-route').first).to_be_visible()
        page.emulate_media(reduced_motion='no-preference')
        expect(panel.locator('[data-tree-node="ngu-kiem-phi-hong"]')).to_have_class('skills-tree-node on-route')
        activate(panel.locator('[data-tree-open]'))
        expect(panel.locator('[data-skills-name]')).to_have_text('Vạn Kiếm Quy Tông')
        activate(panel.locator('[data-skill-entry="kiem-khi"]'))
        expect(panel.locator('[data-skill-entry]')).to_have_count(22)
        expect(panel.locator('[data-passive-slot]')).to_have_count(3)
        expect(panel.locator('[data-skill-slot="1"]')).to_have_attribute('data-slot-state', 'fixed')
        expect(presets).to_have_count(3)
        expect(panel.locator('[data-skill-form="focus"]')).to_be_disabled()
        for box in (dialog, panel, panel.locator('.skills-hotbar'), panel.locator('.skills-passivebar')):
            assert box.evaluate('el => el.scrollWidth <= el.clientWidth + 1')

    page.add_init_script("""if (!localStorage.getItem("luyen-kiem:journey:v1:thanh-van")) {
      localStorage.setItem("luyen-kiem:journey:v1:thanh-van",JSON.stringify({
        tier:"luyen-khi-1",journeys:{"chuong-1":{flags:["drill","guide-skills"]}}
      }));
    }""")
    if touch:
        # A veteran keeps a high-tier skill even before meeting the new study conditions.
        page.add_init_script(f"""if (!localStorage.getItem('{STORAGE}')) {{
          localStorage.setItem('{STORAGE}', JSON.stringify({{
            learned:['kiem-vuc'], slots:[null,null,'kiem-vuc'], sword:{{mastery:{{'kiem-khi':15}}}}
          }}));
        }}""")
    page.goto(url + '#khe-truc')
    open_book()
    # The banner, tabs and discipline picker must leave all buttons reachable.
    assert dialog.evaluate(r"""async dialog => {
      await document.fonts.ready;
      const header = dialog.querySelector('.hud-dialog-heading');
      const art = getComputedStyle(header, '::before').backgroundImage;
      const image = new Image();
      image.src = art.match(/url\("([^"]+)"\)/)?.[1] ?? '';
      await image.decode();
      const items = dialog.querySelectorAll('.hud-dialog-close, .skill-paths button, .skills-pages button');
      return [...items].every(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
    }"""), 'Banner tải được và các nút điều hướng đều bấm được'
    if touch:
        expect(panel.locator('[data-skills-xp]')).to_have_text('15 / 60 điểm')
        activate(panel.locator('[data-skill-entry="tang-phong-bo"]'))
        activate(learn)
        activate(assign)
        activate(panel.locator('[data-skill-slot="2"]'))
        expect(panel.locator('[data-skill-slot="2"]')).to_have_attribute('data-slot-state', 'filled')
    else:
        # Multi-hit techniques count every pulse. Mutually exclusive zones are not added.
        for skill, total in [('ngu-kiem-phi-hong', '104'), ('kiem-vuc', '22')]:
            activate(panel.locator(f'[data-skill-entry="{skill}"]'))
            expect(panel.locator('[data-skills-combo-damage]')).to_have_text(total)
        activate(panel.locator('[data-skill-entry="thien-kiem-tram"]'))
        expect(panel.locator('[data-skills-damage-total]')).to_be_hidden()
        activate(passive_tab)
        activate(passive)
        expect(passive).to_have_attribute('data-can-learn', 'false')
        expect(learn).to_be_hidden()
        expect(panel.locator('[data-skills-requirements]')).to_contain_text('0/3')
        activate(dialog.locator('.hud-dialog-close'))
        # Q locks onto the nearest training post. Each strike earns 1, the finisher earns 2.
        page.keyboard.press('KeyQ')
        for _ in range(3):
            page.keyboard.press('KeyJ')
        page.wait_for_function("key => JSON.parse(localStorage.getItem(key))?.sword?.mastery['kiem-khi'] === 4",
                               arg=STORAGE, timeout=7000)
        expect(page.locator('#sword-notice')).to_contain_text('Có thể học Dẫn Khí Quy Kiếm')
        activate(shortcut)
        expect(presets.nth(1)).to_be_disabled()
        expect(panel.locator('[data-skills-combat-lock]')).to_be_visible()
        expect(presets.nth(1)).to_be_enabled(timeout=7500)
        activate(book)
        activate(panel.locator('[data-skill-kind="active"]'))
        expect(panel.locator('[data-skills-xp]')).to_have_text('4 / 15 điểm')

    activate(book)
    activate(passive_tab)
    expect(panel.locator('[data-skill-entry]')).to_have_count(15)
    activate(passive)
    expect(passive).to_have_attribute('data-can-learn', 'true')
    activate(learn)
    expect(passive).to_have_attribute('data-learned', 'true')
    activate(assign)
    activate(first)
    expect(first).to_contain_text('Dẫn Khí Quy Kiếm')
    activate(presets.nth(1))
    expect(first).to_have_attribute('data-slot-state', 'filled')
    activate(third)
    activate(passive)
    expect(first).to_have_attribute('data-slot-state', 'empty')
    activate(presets.nth(2))
    activate(panel.locator('[data-skills-action="remove"]'))
    expect(third).to_have_attribute('data-slot-state', 'empty')

    page.reload()
    open_book()
    if not touch:
        expect(panel.locator('[data-skills-xp]')).to_have_text('4 / 15 điểm')
    activate(build)
    expect(presets.nth(2)).to_have_attribute('aria-pressed', 'true')
    expect(panel.locator('[data-passive-slot][data-slot-state="filled"]')).to_have_count(0)
    activate(presets.nth(1))
    expect(third).to_contain_text('Dẫn Khí Quy Kiếm')
    activate(presets.first)
    expect(first).to_contain_text('Dẫn Khí Quy Kiếm')
    expect(third).to_have_attribute('data-slot-state', 'empty')
    if touch:
        expect(panel.locator('[data-skill-slot="2"]')).to_have_attribute('aria-label', 'Ô 2, Phá Phong Kiếm')
        expect(panel.locator('[data-skill-slot="3"]')).to_have_attribute('aria-label', 'Ô 3, Kiếm Vực')
        activate(dialog.locator('.hud-dialog-close'))
        expect(page.locator('[data-cast-slot="2"]')).to_have_attribute('aria-label', 'Ô 2, Phá Phong Kiếm')


def sword_intent(page, touch):
    def activate(control):
        control.tap() if touch else control.click()

    shortcut = page.locator('#hud-shortcuts [data-hud-page="skills"]')
    panel = page.locator('#feature-dialog [data-hud-panel="skills"]')
    basic = panel.locator('[data-skill-form="base"]')
    focus = panel.locator('[data-skill-form="focus"]')
    flow = panel.locator('[data-skill-form="flow"]')
    presets = panel.locator('[data-skill-loadout]')
    meter = page.locator('#sword-intent')

    def reload_book():
        page.reload()
        ready(page, 'khe-truc', timeout=30000)
        expect(page.locator('#map-transition')).to_be_hidden(timeout=15000)
        expect(meter).to_be_visible()
        expect(meter).to_have_js_property('value', 0)
        activate(shortcut)
        activate(panel.locator('[data-skills-page="book"]'))
        activate(panel.locator('[data-skill-entry="van-kiem-quy-tong"]'))
        expect(panel.locator('[data-skills-ultimate]')).to_be_visible()

    # The next profile already learned all three arts before the new study requirements.
    page.evaluate("""([key, learned]) => localStorage.setItem(key, JSON.stringify({
        learned, slots:[null,...learned], sword:{mastery:{'van-kiem-quy-tong':60}}
    }))""", [STORAGE, SWORD_ARTS])
    reload_book()
    expect(basic).to_have_attribute('aria-pressed', 'true')
    activate(focus)
    expect(focus).to_have_attribute('aria-pressed', 'true')
    activate(panel.locator('[data-skills-page="build"]'))
    activate(presets.nth(1))
    activate(panel.locator('[data-skills-page="book"]'))
    expect(focus).to_have_attribute('aria-pressed', 'true')
    activate(flow)
    reload_book()
    expect(flow).to_have_attribute('aria-pressed', 'true')
    activate(panel.locator('[data-skills-page="build"]'))
    activate(presets.first)
    activate(panel.locator('[data-skills-page="book"]'))
    expect(focus).to_have_attribute('aria-pressed', 'true')
    activate(page.locator('#feature-dialog .hud-dialog-close'))

    # Fill the meter through real training hits, including the final strike of each combo.
    target = page.locator('#target-button')
    if touch:
        target.tap()
    else:
        page.keyboard.press('KeyQ')
    expect(target).to_have_attribute('aria-pressed', 'true')
    deadline = monotonic() + 30
    while meter.evaluate('el => el.value') < 100 and monotonic() < deadline:
        if touch:
            page.locator('#strike').tap()
        else:
            page.keyboard.press('KeyJ', delay=110)
    expect(meter).to_have_js_property('value', 100)
    expect(page.locator('#combo-count')).to_be_hidden()
    ready_arts = page.locator('[data-cast-slot][data-sword-empowered]')
    expect(ready_arts).to_have_count(3)

    # Cancel a charge, then manually release a different ultimate on the locked post.
    if touch:
        with touch_session(page) as send:
            send('touchStart', center(button(page, 3)))
            expect(page.locator('.sword-charge')).to_be_visible()
            send('touchCancel')
    else:
        page.keyboard.down('Digit3')
        expect(page.locator('.sword-charge')).to_be_visible()
        page.keyboard.press('Escape')
        page.keyboard.up('Digit3')
    expect(ready_arts).to_have_count(3)
    expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
    activate(button(page, 2))
    expect(meter).to_have_js_property('value', 0)
    expect(ready_arts).to_have_count(0)
    expect(page.locator('#hero-qi-value')).to_have_text('23 / 60')
    # Vạn Kiếm has four waves and one final impact, but only one award and no self-charge.
    page.wait_for_function("key => JSON.parse(localStorage.getItem(key)).sword.mastery['van-kiem-quy-tong'] === 61",
                           arg=STORAGE, timeout=8000)
    # Natural qi regeneration starts after the final impact.
    expect(page.locator('#hero-qi-value')).not_to_have_text('23 / 60', timeout=8000)
    assert page.evaluate("key => JSON.parse(localStorage.getItem(key)).sword.mastery['van-kiem-quy-tong']", STORAGE) == 61
    expect(meter).to_have_js_property('value', 0)


def run():
    handler = partial(QuietHandler, directory=ROOT)
    with BrowserTestServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        try:
            for touch, width, height in [(False, 1280, 720), (True, 390, 844)]:
                page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
                failures = []
                page.on('pageerror', lambda error: failures.append(str(error)))
                page.add_init_script(f'({OBSERVE_CANVAS})()')
                study(page, f'http://127.0.0.1:{server.server_port}/', touch)
                sword_intent(page, touch)
                assert not failures, failures
                page.close()
                print(f'Kiếm Phổ passed on {width}×{height}.', flush=True)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    run()
