"""BROWSER_EXECUTABLE=/usr/bin/chromium python tests/sword_aim_smoke.py"""

import os
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_smoke import ROOT, BrowserTestServer, QuietHandler, OBSERVE_CANVAS, ready


SKILLS = """() => {
  const learned = ['tang-phong-bo','thien-kiem-tram','thien-kiem-liet-dia','kim-lang-phe','ngu-kiem-phi-hong'];
  localStorage.setItem('luyen-kiem:skills:v1:thanh-van', JSON.stringify({learned,slots:[null,...learned]}));
}"""


def button(page, slot):
    return page.locator(f'[data-cast-slot="{slot}"]')


def center(element):
    box = element.bounding_box()
    return (box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)


def world_point(page, x, y):
    # Follow the rendered camera, including zoom and portrait letterboxing.
    return page.locator('#world').evaluate("""(view,[x,y]) => {
      const rc = view.getBoundingClientRect(), c = courtyardCamera;
      let sx=rc.width/view.width, sy=rc.height/view.height;
      if (getComputedStyle(view).objectFit==='contain') sx=sy=Math.min(sx,sy);
      return [rc.left+(rc.width-view.width*sx)/2+(x-c.x)*c.scale*sx,
              rc.top+(rc.height-view.height*sy)/2+(y-c.y)*c.scale*sy];
    }""", [x, y])


def aiming(page, slot):
    expect(page.locator('#world[data-aiming]')).to_be_visible()
    expect(page.locator('#skill-aim-hint')).to_be_visible()
    expect(page.locator(f'[data-cast-slot="{slot}"][data-skill-aiming]')).to_be_visible()
    expect(button(page, slot).locator('.hud-skill-timer')).to_be_hidden()


def released(page, slot, *, cast=False):
    expect(page.locator('#world[data-aiming]')).to_have_count(0)
    expect(page.locator('#skill-aim-hint')).to_be_hidden()
    expect(page.locator('#sword-aim-cancel')).to_be_hidden()
    expect(page.locator('#sword-aim-stick')).to_be_hidden()
    expect(page.locator('[data-skill-aiming]')).to_have_count(0)
    timer = button(page, slot).locator('.hud-skill-timer')
    if cast:
        expect(timer).to_be_visible()
    else:
        expect(timer).to_be_hidden()
        expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')


def desktop_layout(page):
    # The mouse must reach a slot directly, even in the two-row dock.
    for width, height in [(740, 460), (800, 450), (1280, 720)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.mouse.move(*center(button(page, 3)))
        page.mouse.down()
        aiming(page, 3)
        expect(page.locator('.controls').first).to_be_hidden()
        assert page.evaluate("""() => {
            const box = selector => document.querySelector(selector).getBoundingClientRect();
            const menu = box('#hud-shortcuts'), hint = box('#skill-aim-hint');
            return box('#sword-aim-cancel').bottom < menu.top &&
              menu.bottom <= box('.hud-skill-bar').top &&
              hint.top > box('.hud-dock').bottom && hint.bottom <= innerHeight;
        }"""), (width, height)
        # A stationary press must not aim at the ground under the HUD.
        expect(page.locator('.sword-aim-instruction')).to_contain_text('Kéo để ngắm')
        page.mouse.up()
        released(page, 3)
        expect(page.locator('.controls').first).to_be_visible()


def desktop(page):
    def drag(slot, x, y):
        page.mouse.move(*center(button(page, slot)))
        page.mouse.down()
        page.mouse.move(*world_point(page, x, y), steps=3)
        aiming(page, slot)

    desktop_layout(page)
    # Moving back to the hotbar cancels instead of casting through the HUD.
    drag(2, 690, 310)
    page.mouse.move(*center(button(page, 5)))
    expect(page.locator('.sword-aim-instruction')).to_have_text('Thả để hủy')
    page.mouse.up()
    released(page, 2)

    # Ground skills with no enemy lock must not spend qi on an empty cast.
    page.keyboard.press('Digit5')
    aiming(page, 5)
    page.keyboard.press('Digit5')
    released(page, 5)
    page.mouse.move(*world_point(page, 650, 280))
    page.keyboard.down('Digit3')
    aiming(page, 3)
    page.keyboard.press('Escape')
    page.keyboard.up('Digit3')
    released(page, 3)

    # Tapping again cancels, but dragging the same slot must still work.
    page.keyboard.press('Digit4')
    aiming(page, 4)
    drag(4, 855, 300)  # Outside the 160-unit ground range.
    expect(page.locator('.sword-aim-instruction')).to_contain_text('Ngoài tầm')
    page.mouse.up()
    released(page, 4)

    drag(4, 570, 290)
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    page.mouse.up()
    released(page, 4)

    # A stolen pointer must not cast even when released over a valid point.
    button(page, 4).evaluate("""button => button.addEventListener('gotpointercapture',
      event => button.capturedId=event.pointerId, {once:true})""")
    drag(4, 570, 290)
    button(page, 4).evaluate("button => button.releasePointerCapture(button.capturedId)")
    page.mouse.move(*world_point(page, 571, 290))
    released(page, 4)
    page.mouse.up()
    released(page, 4)

    # Missing a target must not silently switch to the nearest training post.
    drag(6, 742, 277)
    expect(page.locator('.sword-aim-instruction')).to_contain_text('Chọn mục tiêu trong tầm')
    page.mouse.up()
    released(page, 6)

    page.keyboard.press('Digit4')
    aiming(page, 4)
    page.mouse.click(*world_point(page, 570, 290))
    released(page, 4, cast=True)
    expect(page.locator('#hero-qi-value')).to_have_text('36 / 60')
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    # Holding a skill to prepare for cooldown expiry must not indicate
    # that the game can already accept it or charge for it twice.
    page.keyboard.down('Digit4')
    expect(page.locator('.sword-aim-instruction')).to_contain_text('Đang hồi chiêu')
    page.keyboard.up('Digit4')
    expect(page.locator('#skill-aim-hint')).to_be_hidden()
    expect(page.locator('#hero-qi-value')).to_have_text('36 / 60')

    # Q selects the left post at spawn. A free-aim lunge must go right
    # and up, then return control to the unchanged lock.
    page.keyboard.press('KeyQ')
    lock = page.locator('#target-button')
    expect(lock).to_have_attribute('aria-pressed', 'true')
    page.keyboard.down('Digit2')
    aiming(page, 2)
    page.mouse.move(*world_point(page, 723, 321))
    page.keyboard.up('Digit2')
    released(page, 2, cast=True)
    page.wait_for_function('courtyardHero.x > 710 && courtyardHero.y < 334', timeout=4000)
    expect(lock).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')

    drag(6, 690, 356)
    page.mouse.up()
    released(page, 6, cast=True)
    expect(lock).to_have_attribute('aria-pressed', 'true')


def landscape(page):
    cdp = page.context.new_cdp_session(page)

    def touch(event, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [
            {'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(points, 1)]})

    try:
        skill = center(button(page, 5))
        drag = (skill[0] - 36, skill[1] - 30)
        # Returning the stick to neutral after dragging ends the gesture.
        touch('touchStart', skill)
        touch('touchMove', drag)
        aiming(page, 5)
        touch('touchMove', skill)
        touch('touchEnd')
        released(page, 5)
        for cancel in ('touchCancel', 'touchEnd'):
            touch('touchStart', skill)
            touch('touchMove', drag)
            aiming(page, 5)
            if cancel == 'touchEnd':
                cross = page.locator('#sword-aim-cancel')
                expect(cross).to_be_in_viewport()
                touch('touchMove', center(cross))
            touch(cancel)
            released(page, 5)

        # The movement pointer must survive a second finger aiming a skill.
        stick = center(page.locator('#mobile-joystick'))
        right = (stick[0] + 34, stick[1])
        blade = center(button(page, 3))
        touch('touchStart', stick)
        touch('touchMove', right)
        touch('touchStart', right, blade)
        touch('touchMove', right, (blade[0] - 50, blade[1] - 24))
        aiming(page, 3)
        expect(page.locator('#mobile-joystick[data-active]')).to_be_visible()
        page.wait_for_function('x => courtyardHero.x > x + 2', arg=page.evaluate('courtyardHero.x'), timeout=2500)
        expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
        touch('touchEnd')
        released(page, 3, cast=True)
        expect(page.locator('#hero-qi-value')).to_have_text('35 / 60')
    finally:
        cdp.detach()


def portrait(page):
    for name in ('character', 'skills', 'mounts'):
        expect(page.locator(f'#hud-shortcuts [data-hud-page="{name}"]')).to_be_in_viewport(ratio=1)
    button(page, 5).tap()
    aiming(page, 5)
    page.touchscreen.tap(*world_point(page, 570, 300))
    released(page, 5, cast=True)
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    button(page, 2).tap()
    released(page, 2, cast=True)


def run():
    handler = partial(QuietHandler, directory=ROOT)
    with BrowserTestServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        try:
            for scenario, width, height in [(desktop, 1280, 720), (landscape, 844, 390), (portrait, 390, 844)]:
                mobile = scenario is not desktop
                page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=mobile, is_mobile=mobile)
                failures = []
                page.on('pageerror', lambda error: failures.append(str(error)))
                page.add_init_script(f'({OBSERVE_CANVAS})()')
                page.add_init_script(f'({SKILLS})()')
                page.goto(f'http://127.0.0.1:{server.server_port}/#khe-truc')
                ready(page, 'khe-truc', timeout=15000)
                expect(page.locator('#map-transition')).to_be_hidden(timeout=15000)
                scenario(page)
                assert not failures, failures
                page.close()
                print(f'Kiếm Tu aim passed on {scenario.__name__} {width}×{height}.', flush=True)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    run()
