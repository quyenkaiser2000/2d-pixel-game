import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OBSERVE_CANVAS = """() => {
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    if (this.canvas.id === 'world' && (image.src?.endsWith('/hero.png') || image.dataset?.atlas === 'hero')) {
      const {e: x, f: y} = this.getTransform();
      window.heroPosition = {x, y};
      window.heroDraws = (window.heroDraws ?? 0) + 1;
      if (image.dataset?.atlas === 'hero' && window.snowCamera) {
        window.snowHero = {x: x/3+window.snowCamera.x, y: y/3+window.snowCamera.y};
      }
    }
    if (this.canvas.id === 'world' && image.width === 1780 && image.height === 1180 && args.length === 8) {
      window.snowCamera = {x: args[0]/2, y: args[1]/2};
    }
    if (this.canvas.id === 'world' && /kiem-khach-(di-cheo|chem-cheo)/.test(image.src ?? '')) {
      const diagonal = image.src.includes('di-cheo') ? 'walk' : 'strike';
      (window.diagonalDraws ??= {})[diagonal] = true;
    }
    return drawImage.call(this, image, ...args);
  };
  const fillRect = CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect = function (...args) {
    if (this.canvas.id === 'world' && this.fillStyle === '#d8f7fb') {
      window.swordParticles = (window.swordParticles ?? 0) + 1;
    }
    return fillRect.apply(this, args);
  };
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def ready(page, id):
    expect(page.locator(f'[data-map="{id}"]')).to_have_attribute('aria-pressed', 'true')
    page.wait_for_function('window.heroDraws > 0')
    expect(page.locator('#load-error')).to_be_hidden()


def snow_encounter(page, url):
    page.goto(url + '#rung-tuyet')
    ready(page, 'rung-tuyet')
    expect(page.locator('#encounter')).to_be_visible()
    for key in ('KeyW', 'KeyD'):
        page.keyboard.down(key)
    try:
        page.wait_for_function('window.diagonalDraws?.walk')
        page.keyboard.press('KeyJ')
        page.wait_for_function('window.diagonalDraws?.strike')
    finally:
        for key in ('KeyW', 'KeyD'):
            page.keyboard.up(key)

    page.locator('[data-map="khe-truc"]').click()
    ready(page, 'khe-truc')
    expect(page.locator('#encounter')).to_be_hidden()
    expect(page.locator('#target-button')).to_be_hidden()
    page.locator('[data-map="rung-tuyet"]').click()
    ready(page, 'rung-tuyet')
    expect(page.locator('#encounter-status')).to_contain_text('Qua cầu')
    page.keyboard.down('KeyW')
    try:
        page.wait_for_function('window.snowHero?.y <= 295')
    finally:
        page.keyboard.up('KeyW')
    page.keyboard.down('KeyA')
    try:
        page.wait_for_function('window.snowHero?.x < 190')
    finally:
        page.keyboard.up('KeyA')
    page.keyboard.press('KeyQ')
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'true')
    for _ in range(3):
        page.keyboard.press('KeyJ')
    page.wait_for_function("document.querySelector('#wolf-health').value < 85")


def desktop(page, url):
    page.goto(url)
    for id, title in [('rung-tuyet', 'Bãi luyện kiếm'), ('khe-truc', 'Võ Quán Khê Trúc')]:
        page.locator(f'[data-map="{id}"]').click()
        ready(page, id)
        expect(page.locator('#combat-status')).to_have_text(title)

        x = page.evaluate('heroPosition.x')
        page.keyboard.down('ArrowRight')
        try:
            page.wait_for_function('x => heroPosition.x > x', arg=x + 3)
        finally:
            page.keyboard.up('ArrowRight')

        page.evaluate('window.swordParticles = 0')
        for _ in range(3):
            page.keyboard.press('KeyJ')
        expect(page.locator('#combat-status')).to_contain_text('3/3 · Xuyên Tuyết')
        page.wait_for_function('window.swordParticles > 0')
        expect(page.locator('#combat-status')).to_have_text(title)
        page.keyboard.press('Shift')
        expect(page.locator('#combat-status')).to_contain_text('Lướt')
        expect(page.locator('#dash')).to_have_class('cooldown')

    page.go_back()
    ready(page, 'rung-tuyet')
    page.reload()
    ready(page, 'rung-tuyet')


def touch(page, url):
    page.goto(url + '#khe-truc')
    ready(page, 'khe-truc')
    box = page.locator('[data-key="ArrowRight"]').bounding_box()
    x = page.evaluate('heroPosition.x')
    cdp = page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {
        'type': 'touchStart',
        'touchPoints': [{'x': box['x'] + box['width']/2, 'y': box['y'] + box['height']/2}],
    })
    try:
        page.wait_for_function('x => heroPosition.x > x', arg=x + 3)
    finally:
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    page.locator('#strike').tap()
    expect(page.locator('#combat-status')).to_contain_text('Hoành Trảm')
    page.wait_for_function('window.swordParticles > 0')
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    page.locator('#dash').tap()
    expect(page.locator('#combat-status')).to_contain_text('Lướt')


def main():
    handler = partial(QuietHandler, directory=ROOT.parent)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f'http://127.0.0.1:{server.server_port}/{ROOT.name}/'
        failures = []
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
                desktop_page = browser.new_page(viewport={'width': 1280, 'height': 720})
                touch_page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
                for page in (desktop_page, touch_page):
                    page.on('pageerror', lambda error: failures.append(str(error)))
                    page.on('console', lambda msg: failures.append(msg.text) if msg.type == 'error' else None)
                    page.add_init_script(f"({OBSERVE_CANVAS})()")
                # Chromium reports missing favicons in the console without a page error.
                for page in (desktop_page, touch_page):
                    page.route('**/favicon.ico', lambda route: route.fulfill(status=204))
                desktop(desktop_page, url)
                snow_encounter(desktop_page, url)
                touch(touch_page, url)
                browser.close()
        finally:
            server.shutdown()
            worker.join()
    assert not failures, failures
    print('Hai map hoạt động khi tải trực tiếp và đổi map. Đã kiểm tra di chuyển, chém chéo, lướt và khóa Tuyết Lang.')


if __name__ == '__main__':
    main()
