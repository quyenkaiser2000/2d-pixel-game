"""BROWSER_EXECUTABLE=/usr/bin/chromium python tests/sword_study_smoke.py"""

import os
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_smoke import ROOT, BrowserTestServer, QuietHandler, OBSERVE_CANVAS, ready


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

    def open_book():
        ready(page, 'khe-truc', timeout=30000)
        expect(page.locator('#map-transition')).to_be_hidden(timeout=15000)
        activate(shortcut)
        expect(panel).to_be_visible()
        expect(panel.locator('[data-skill-entry]')).to_have_count(10)
        expect(panel.locator('[data-passive-slot]')).to_have_count(3)
        expect(panel.locator('[data-skill-slot="1"]')).to_have_attribute('data-slot-state', 'fixed')
        expect(presets).to_have_count(3)
        for box in (dialog, panel, panel.locator('.skills-hotbar'), panel.locator('.skills-passivebar')):
            assert box.evaluate('el => el.scrollWidth <= el.clientWidth + 1')

    if touch:
        # A veteran keeps a high-tier skill even before meeting the new study conditions.
        page.add_init_script(f"""if (!localStorage.getItem('{STORAGE}')) {{
          localStorage.setItem('{STORAGE}', JSON.stringify({{
            learned:['kiem-vuc'], slots:[null,null,'kiem-vuc'], sword:{{mastery:{{'kiem-khi':15}}}}
          }}));
        }}""")
    page.goto(url + '#khe-truc')
    open_book()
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
        activate(panel.locator('[data-skill-kind="active"]'))
        expect(panel.locator('[data-skills-xp]')).to_have_text('4 / 15 điểm')

    activate(passive_tab)
    expect(panel.locator('[data-skill-entry]')).to_have_count(6)
    activate(passive)
    expect(passive).to_have_attribute('data-can-learn', 'true')
    activate(learn)
    expect(passive).to_have_attribute('data-learned', 'true')
    activate(assign)
    activate(first)
    expect(first).to_contain_text('Dẫn Khí Quy Kiếm')
    activate(presets.nth(1))
    expect(first).to_have_attribute('data-slot-state', 'filled')
    activate(assign)
    activate(third)
    expect(first).to_have_attribute('data-slot-state', 'empty')
    activate(presets.nth(2))
    activate(panel.locator('[data-skills-action="remove"]'))
    expect(third).to_have_attribute('data-slot-state', 'empty')

    page.reload()
    open_book()
    if not touch:
        expect(panel.locator('[data-skills-xp]')).to_have_text('4 / 15 điểm')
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
                assert not failures, failures
                page.close()
                print(f'Kiếm Phổ passed on {width}×{height}.', flush=True)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    run()
