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
    if (this.canvas.id === 'world' && image.dataset?.map === 'rung-tuyet' && args.length === 8) {
      window.snowCamera = {x: args[0]/2, y: args[1]/2};
    }
    if (this.canvas.id === 'world' && image.dataset?.map === 'khe-truc' && args.length === 8) {
      const [x,y,w,h,dx,dy,dw,dh] = args;
      window.courtyardVisible = x>=0 && y>=0 && x+w<=image.width && y+h<=image.height &&
        dx===0 && dy===0 && dw===640 && dh===360;
    }
    if (this.canvas.id === 'world' && /kiem-khach-(di-cheo|chem-cheo)/.test(image.src ?? '')) {
      const diagonal = image.src.includes('di-cheo') ? 'walk' : 'strike';
      (window.diagonalDraws ??= {})[diagonal] = true;
    }
    if (this.canvas.id === 'world' && image.dataset?.atlas === 'hero-diagonal-idle') {
      window.diagonalIdleRow = args[1] / args[3];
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
    if id == 'khe-truc':
        page.wait_for_function('window.courtyardVisible === true')
    expect(page.locator('#load-error')).to_be_hidden()


def tong_mon_start(page, url):
    page.goto(url)
    ready(page, 'tong-mon')
    expect(page.locator('#journey-zone')).to_have_text('Sơn môn')
    expect(page.locator('#journey-objective')).to_contain_text('leo bậc đá')
    expect(page.locator('#encounter')).to_be_hidden()
    blocked_bridges = page.evaluate("""async url => {
      const [{createMap},{bridges}]=await Promise.all([
        import(new URL('src/maps/tong-mon/map.js',url)),
        import(new URL('src/maps/tong-mon/layout.js',url))
      ]);
      const {canWalk}=createMap(document.createElement('canvas').getContext('2d'));
      return bridges.filter(bridge=>bridge.stations.some(({x,y})=>!canWalk(x,y))).map(bridge=>bridge.id);
    }""", url)
    assert not blocked_bridges, blocked_bridges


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
    page.wait_for_function('window.diagonalIdleRow === 1')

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


def snow_expansion(page, url):
    page.goto(url + '?explore=1#rung-tuyet')
    ready(page, 'rung-tuyet')
    routes = page.evaluate("""async url => {
      const {createMap} = await import(new URL('src/maps/snow-forest.js', url));
      const {lakeEdge} = await import(new URL('src/maps/snow-expansion.js', url));
      const world = createMap(document.createElement('canvas').getContext('2d'), () => 0);
      const {mapWidth, mapHeight, canWalk, onIce, riverX, riverHalfWidth, snowLocation, spawn} = world;
      const step = 5, columns = Math.ceil(mapWidth / step);
      const queue = [], seen = new Set();
      const key = (x,y) => Math.round(x/step) + Math.round(y/step)*columns;
      function visit(x,y) {
        if (!canWalk(x,y) || seen.has(key(x,y))) return;
        seen.add(key(x,y));
        queue.push([x,y]);
      }
      visit(...spawn.map(value => Math.round(value/step)*step));
      for (let i=0;i<queue.length;i++) {
        const [x,y] = queue[i];
        visit(x+step,y);
        visit(x-step,y);
        visit(x,y+step);
        visit(x,y-step);
      }
      const destinations = [[800,170],[600,110],[1205,375],[1135,165],[110,150],
        [1275,650],[415,790],[145,295]];
      let oldLake=0, newLake=0;
      for (let x=620;x<1180;x+=2) {
        for (let y=45;y<295;y+=2) {
          const oldEdge=((x-801+Math.sin(y*.06)*13)/150)**2+
            ((y-170+Math.sin(x*.027)*9)/83)**2;
          if (oldEdge<.94) oldLake++;
          if (lakeEdge(x,y)<.94) newLake++;
        }
      }
      return {
        size: [mapWidth,mapHeight],
        unreachable: destinations.filter(([x,y])=>!seen.has(key(x,y))).map(([x,y])=>snowLocation(x,y)),
        north: canWalk(riverX(112),112),
        south: canWalk(riverX(790),790),
        blocked: [-29,0,29].every(offset=>!canWalk(riverX(450)+offset,450)),
        riverWidth: riverHalfWidth*2,
        bridge: [-38,0,38].every(offset=>canWalk(riverX(world.bridgeY)+offset,world.bridgeY)),
        twiceLakeArea: Math.abs(newLake/oldLake-2)<.05,
        separated: [320,410,510,610].every(x=>!onIce(x,80)),
        waterfallPool: onIce(1114,143) && !canWalk(1114,143) && canWalk(1114,161),
        ridge: !canWalk(1135,70) && !canWalk(1470,65) && canWalk(1135,165)
      };
    }""", url)
    assert routes == {
        'size': [1500, 950], 'unreachable': [], 'north': True, 'south': True,
        'blocked': True, 'riverWidth': 60, 'bridge': True, 'twiceLakeArea': True,
        'separated': True, 'waterfallPool': True, 'ridge': True,
    }, routes

    def walk_until(key, condition):
        page.keyboard.down(key)
        try:
            page.wait_for_function(condition, timeout=6000)
        finally:
            page.keyboard.up(key)

    for key, condition in [
        ('KeyD', 'snowHero?.x >= 470'), ('KeyW', 'snowHero?.y <= 250'),
        ('KeyD', 'snowHero?.x >= 485'), ('KeyW', 'snowHero?.y <= 225'),
        ('KeyD', 'snowHero?.x >= 500'), ('KeyW', 'snowHero?.y <= 186'),
        ('KeyD', 'snowHero?.x >= 525'), ('KeyW', 'snowHero?.y <= 159'),
        ('KeyD', 'snowHero?.x >= 740'),
    ]:
        walk_until(key, condition)
    expect(page.locator('#combat-status')).to_have_text('Hồ đóng băng')
    release_x = page.evaluate('snowHero.x')
    page.wait_for_function('x => snowHero.x > x + 5', arg=release_x, timeout=2000)
    walk_until('KeyD', 'snowHero?.x >= 1095')
    expect(page.locator('#combat-status')).to_have_text('Thác đóng băng')


def desktop(page, url):
    page.goto(url)
    page.evaluate("""() => window.addEventListener('hashchange', event => {
      if (window.blockMapHashchange) event.stopImmediatePropagation();
    }, true)""")
    for id, title in [('rung-tuyet', 'Bãi luyện kiếm'), ('khe-truc', 'Võ Quán Khê Trúc')]:
        page.evaluate('blocked => { window.blockMapHashchange = blocked; }', id == 'khe-truc')
        page.locator(f'[data-map="{id}"]').click()
        ready(page, id)
        page.evaluate('window.blockMapHashchange = false')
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


def courtyard_sword_pose(page, url):
    page.goto(url + '?pose=1#khe-truc')
    ready(page, 'khe-truc')
    send_keys = """type => ['KeyW','KeyD'].forEach(code =>
      window.dispatchEvent(new KeyboardEvent(type, {code, cancelable:true})))"""
    page.evaluate(send_keys, 'keydown')
    try:
        page.wait_for_function('window.diagonalDraws?.walk')
    finally:
        page.evaluate(send_keys, 'keyup')
    page.wait_for_function('window.diagonalIdleRow === 1')
    for keys, label in [
        (['KeyW', 'KeyD'], 'Lên phải'), (['KeyS', 'KeyD'], 'Xuống phải'),
        (['KeyS', 'KeyA'], 'Xuống trái'), (['KeyW', 'KeyA'], 'Lên trái'),
    ]:
        set_keys = """([type,keys]) => keys.forEach(code =>
          window.dispatchEvent(new KeyboardEvent(type, {code, cancelable:true})))"""
        page.evaluate("window.diagonalDraws = {}")
        page.evaluate(set_keys, ['keydown', keys])
        try:
            page.keyboard.press('KeyJ')
            expect(page.locator('#combat-status')).to_contain_text('Hoành Trảm · ' + label)
            page.wait_for_function('window.diagonalDraws?.strike === true')
            page.keyboard.press('Shift')
            expect(page.locator('#combat-status')).to_have_text('Lướt · ' + label)
        finally:
            page.evaluate(set_keys, ['keyup', keys])
        expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
        expect(page.locator('#dash')).not_to_have_class('cooldown')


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
                tong_mon_start(desktop_page, url)
                desktop(desktop_page, url)
                snow_encounter(desktop_page, url)
                snow_expansion(desktop_page, url)
                courtyard_sword_pose(desktop_page, url)
                touch(touch_page, url)
                browser.close()
        finally:
            server.shutdown()
            worker.join()
    assert not failures, failures
    print('Hai map hoạt động. Võ Quán đã kiểm tra chém và lướt đủ bốn hướng chéo.')
    print('Hồ có diện tích gấp đôi và tách khỏi sông. Có thể trượt từ hồ tới chân thác.')


if __name__ == '__main__':
    main()
