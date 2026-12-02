import os
import re
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import groupby
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
COOLDOWN = re.compile(r'\bcooldown\b')
OBSERVE_CANVAS = """() => {
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    if (this.canvas.id === 'world' && image.dataset?.map === 'sa-mac') {
      window.desertCamera = this.getTransform();
      window.desertLayers = [];
    }
    if (this.canvas.id === 'world' && window.desertCamera && image.src?.endsWith('/vach-da.png')) {
      const {e,f} = this.getTransform(), camera = window.desertCamera;
      const x = Math.round((e-camera.e)/camera.a), y = Math.round((f-camera.f)/camera.d);
      window.desertLayers.push(x + ',' + y);
    }
    if (this.canvas.id === 'world' && window.desertCamera && image.dataset?.oasisLayer) {
      window.desertLayers.push(image.dataset.oasisLayer);
    }
    if (this.canvas.id === 'world' && (image.src?.endsWith('/hero.png') || image.dataset?.atlas === 'hero')) {
      const {e: x, f: y} = this.getTransform();
      window.heroPosition = {x, y};
      window.heroDraws = (window.heroDraws ?? 0) + 1;
      window.desertLayers?.push('hero');
      if (window.desertCamera) {
        const camera = window.desertCamera;
        window.desertHero = {x:(x-camera.e)/camera.a, y:(y-camera.f)/camera.d};
      }
      if (image.dataset?.atlas === 'hero' && window.snowCamera) {
        window.snowHero = {x: x/3+window.snowCamera.x, y: y/3+window.snowCamera.y};
      }
    }
    if (this.canvas.id === 'world' && image.dataset?.map === 'rung-tuyet' && args.length === 8) {
      window.snowCamera = {x: args[0]/2, y: args[1]/2, width: args[6], height: args[7]};
    }
    if (this.canvas.id === 'world' && image.dataset?.map === 'khe-truc' && args.length === 8) {
      const [x,y,w,h,dx,dy,dw,dh] = args;
      window.courtyardVisible = x>=0 && y>=0 && x+w<=image.width && y+h<=image.height &&
        dx===0 && dy===0 && dw===this.canvas.width/3 && dh===this.canvas.height/3;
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
    if (this.canvas.id === 'world' && this.fillStyle === '#b58556' && window.desertLayers &&
        !window.desertLayers.includes('sand-trace')) {
      window.desertLayers.push('sand-trace');
    }
    if (this.canvas.id === 'world' && this.fillStyle === '#d8f7fb') {
      window.swordParticles = (window.swordParticles ?? 0) + 1;
    }
    if (this.canvas.id === 'world' && this.fillStyle === '#d9faff') {
      window.waterSwordParticles = (window.waterSwordParticles ?? 0) + 1;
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


def choose_map(page, id):
    page.locator('#minimap-button').click()
    expect(page.locator('#map-dialog')).to_be_visible()
    page.locator(f'[data-map="{id}"]').click()
    expect(page.locator('#map-dialog')).to_be_hidden()


def startup_errors(browser, url):
    page = browser.new_page()
    try:
        page.goto((ROOT / 'index.html').as_uri() + '#rung-tuyet')
        expect(page.locator('#combat-status')).to_have_text('Cần mở game qua HTTP')
        expect(page.locator('#load-error')).to_be_visible()
        expect(page.locator('#load-error a')).to_have_attribute(
            'href', 'http://127.0.0.1:8000/#rung-tuyet',
        )

        page.route('**/src/main.js', lambda route: route.abort())
        page.goto(url)
        expect(page.locator('#combat-status')).to_have_text('Lỗi khởi động')
        expect(page.locator('#load-error')).to_be_visible()
    finally:
        page.close()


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
    expect(page.locator('#hero-name')).to_have_text('Thanh Vân')
    expect(page.locator('#hero-path')).to_have_text('Kiếm tu')
    expect(page.locator('#hero-realm')).to_have_text('Luyện Khí tầng 1')
    expect(page.locator('#hero-power')).to_have_text('334')
    expect(page.locator('#hero-health-value')).to_have_text('100 / 100')
    expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
    expect(page.locator('#hero-stamina-value')).to_have_text('100 / 100')
    expect(page.locator('.hud-hotbar .hud-slot')).to_have_count(8)
    expect(page.locator('.hud-hotbar button')).to_have_count(1)
    expect(page.locator('#cultivation-progress-value')).to_have_text('0%')
    expect(page.locator('#cultivation-progress')).to_have_attribute('aria-valuetext', '0%')
    expect(page.locator('.hud-cultivation-readout')).to_have_text('0%')


def cultivation_hud(page):
    states = page.evaluate("""async () => {
      const {bindCultivationHud} = await import('./src/ui/hud.js');
      const {recordCultivationBreakthrough} = await import('./src/characters/cultivation.js');
      const panel = document.querySelector('#hud-cultivation').cloneNode(true);
      const show = bindCultivationHud(panel, {matches:false});
      const cultivation = {progress:.98, breakthroughCount:0};
      const label = panel.querySelector('#cultivation-progress-value');
      const states = [];
      const render = time => {
        show(cultivation, time);
        states.push([panel.dataset.state, label.textContent]);
      };
      render(1);
      cultivation.progress=.99;
      render(2);
      cultivation.progress=1;
      render(3);
      recordCultivationBreakthrough(cultivation);
      render(4);
      render(4.5);
      render(5.4);
      return states;
    }""")
    assert states == [
        ['filling', '98%'], ['overflow', '99%'], ['overflow', '100%'],
        ['breakthrough', '100%'], ['breakthrough', '0%'], ['filling', '0%'],
    ], states


def navigation_hud(page):
    expect(page.locator('#minimap-title')).to_have_text('Tông Môn')
    before = page.locator('#minimap-view').evaluate('(map) => map.toDataURL()')
    page.keyboard.down('KeyD')
    try:
        page.wait_for_function("before => document.querySelector('#minimap-view').toDataURL() !== before", arg=before)
    finally:
        page.keyboard.up('KeyD')
    page.locator('#minimap-button').click()
    expect(page.locator('#map-dialog')).to_be_visible()
    expect(page.locator('#map-zone-title')).to_have_text('Tông Môn')
    expect(page.locator('#map-overview')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#map-dialog')).to_be_hidden()

    dialog = page.locator('#feature-dialog')
    for key, title, field, value in [
        ('character', 'Nhân vật', 'name', 'Thanh Vân'),
        ('equipment', 'Trang bị', 'weapon', 'Kiếm cơ bản'),
        ('cultivation', 'Tu vi', 'cultivation', '0%'),
    ]:
        page.locator(f'#hud-shortcuts [data-hud-page="{key}"]').click()
        expect(dialog).to_be_visible()
        expect(dialog.locator('h2')).to_have_text(title)
        expect(dialog.locator(f'[data-hud-panel="{key}"] [data-value="{field}"]')).to_have_text(value)
        page.keyboard.press('KeyJ')
        expect(page.locator('#combo-count')).to_be_hidden()
        dialog.locator('.hud-dialog-close').click()
        expect(dialog).to_be_hidden()


def snow_viewport_resize(page):
    viewport = page.viewport_size
    hero = page.evaluate('({ ...window.snowHero, draws: window.heroDraws })')
    try:
        page.set_viewport_size({'width': 1920, 'height': 847})
        page.wait_for_function("""draws => {
          const canvas = document.querySelector('#world');
          const {x, y, width, height} = canvas.getBoundingClientRect();
          const {a, b, c, d} = canvas.getContext('2d').getTransform();
          return x === 0 && y === 0 && width === 1920 && height === 847 &&
            canvas.width === 2448 && canvas.height === 1080 &&
            a === 3 && b === 0 && c === 0 && d === 3 &&
            window.snowCamera?.width === 816 && window.snowCamera?.height === 360 &&
            window.heroDraws > draws;
        }""", arg=hero['draws'])
        moved = page.evaluate('window.snowHero')
        assert abs(moved['x'] - hero['x']) < 1 and abs(moved['y'] - hero['y']) < 1, (hero, moved)
        expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#encounter')).to_be_visible()
    finally:
        page.set_viewport_size(viewport)
    page.wait_for_function('window.snowCamera?.width === 640 && window.snowCamera?.height === 360')


def snow_encounter(page, url):
    page.goto(url + '#rung-tuyet')
    ready(page, 'rung-tuyet')
    expect(page.locator('#encounter')).to_be_hidden()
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

    choose_map(page, 'khe-truc')
    ready(page, 'khe-truc')
    expect(page.locator('#encounter')).to_be_hidden()
    expect(page.locator('#target-button')).to_be_hidden()
    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    expect(page.locator('#encounter-status')).to_contain_text('Qua cầu')
    expect(page.locator('#hud-lock-state')).to_be_hidden()
    page.keyboard.press('KeyQ')
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'false')
    page.keyboard.down('KeyW')
    try:
        page.wait_for_function('window.snowHero?.y <= 295')
    finally:
        page.keyboard.up('KeyW')
    page.keyboard.down('KeyA')
    try:
        page.wait_for_function('window.snowHero?.x < 380')
    finally:
        page.keyboard.up('KeyA')
    page.keyboard.press('KeyQ')
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#encounter')).to_be_visible()
    expect(page.locator('#encounter')).to_have_attribute('data-rank', 'normal')
    expect(page.locator('#hud-target-name')).to_have_text('Tuyết Lang')
    expect(page.locator('#target-health-value')).to_have_text('85 / 85')
    expect(page.locator('#hud-target-rank')).to_be_hidden()
    expect(page.locator('#hud-lock-state')).to_be_visible()
    expect(page.locator('#hud-target-focus')).to_be_hidden()
    page.keyboard.press('KeyQ')
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#encounter')).to_be_hidden()
    expect(page.locator('#encounter-status')).to_be_visible()
    page.locator('#target-button').click()
    expect(page.locator('#hud-lock-state')).to_be_visible()
    snow_viewport_resize(page)
    page.keyboard.down('KeyA')
    try:
        page.wait_for_function('window.snowHero?.x < 190')
    finally:
        page.keyboard.up('KeyA')
    expect(page.locator('#hud-target-focus')).to_be_visible()
    expect(page.locator('#hud-target-focus-name')).to_have_text('Thanh Vân')
    for _ in range(3):
        page.keyboard.press('Digit1')
    page.wait_for_function("document.querySelector('#target-health').value < 85")
    wolf_hp = page.locator('#target-health').evaluate('(meter) => meter.value')
    expect(page.locator('#target-health-value')).to_have_text(f'{wolf_hp} / 85')
    page.wait_for_function("document.querySelector('#hero-health').value < 100")
    hero_hp = page.locator('#hero-health').evaluate('(meter) => meter.value')
    expect(page.locator('#hero-health-value')).to_have_text(f'{hero_hp} / 100')


def boss_hud(page, url):
    page.goto(url + '#tong-mon')
    ready(page, 'tong-mon')
    page.evaluate("""async () => {
      const {bindTargetHud} = await import('./src/ui/hud.js');
      const showTarget = bindTargetHud(document.querySelector('#encounter'), document.querySelector('#target-button'),
        document.querySelector('#encounter-notice'));
      showTarget({name:'Thủ lĩnh thử nghiệm', rank:'boss', hp:640, maxHp:900, locked:true});
    }""")
    expect(page.locator('#encounter')).to_be_visible()
    expect(page.locator('#encounter')).to_have_attribute('data-rank', 'boss')
    expect(page.locator('#hud-target-name')).to_have_text('Thủ lĩnh thử nghiệm')
    expect(page.locator('#hud-target-rank')).to_have_text('Boss')
    expect(page.locator('#hud-target-rank')).to_be_visible()
    expect(page.locator('#target-health')).to_have_js_property('value', 640)
    expect(page.locator('#target-health-value')).to_have_text('640 / 900')
    expect(page.locator('#hud-lock-state')).to_be_visible()
    expect(page.locator('#retry-encounter')).to_be_hidden()

    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    expect(page.locator('#encounter')).to_be_hidden()
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#hud-lock-state')).to_be_hidden()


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
        choose_map(page, id)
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
        page.keyboard.press('Digit1')
        expect(page.locator('#combo-count')).to_have_text('1/3')
        for _ in range(2):
            page.keyboard.press('KeyJ')
        expect(page.locator('#combat-status')).to_contain_text('3/3 · Xuyên Tuyết')
        expect(page.locator('#combo-count')).to_have_text('3/3')
        page.wait_for_function('window.swordParticles > 0')
        expect(page.locator('#combat-status')).to_have_text(title)
        expect(page.locator('#combo-count')).to_be_hidden()
        page.keyboard.press('Shift')
        expect(page.locator('#combat-status')).to_contain_text('Lướt')
        expect(page.locator('#hero-stamina-value')).to_have_text('80 / 100')
        expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
        expect(page.locator('#dash')).to_have_class(COOLDOWN)
        expect(page.locator('#dash-countdown')).to_have_text(re.compile(r'0,[1-6]s'))
        expect(page.locator('#dash-countdown')).to_be_hidden()
        expect(page.locator('#dash')).not_to_have_class(COOLDOWN)
        assert page.locator('#dash').evaluate("(button) => button.style.getPropertyValue('--charge')") == '100%'

    page.go_back()
    ready(page, 'rung-tuyet')
    page.reload()
    ready(page, 'rung-tuyet')


def desert_hud(page):
    viewport = page.viewport_size
    try:
        page.set_viewport_size({'width':1920, 'height':847})
        choose_map(page, 'sa-mac')
        ready(page, 'sa-mac')
        expect(page.locator('#minimap-title')).to_have_text('Xích Phong Sa Mạc')
        expect(page.locator('#world')).to_have_class('pixelated-map')
        page.wait_for_function("""() => {
          const canvas = document.querySelector('#world');
          const {width, height} = canvas.getBoundingClientRect();
          const {a,d} = canvas.getContext('2d').getTransform();
          return width === 1920 && height === 847 && a === d &&
            Math.abs(canvas.width / canvas.height - width / height) < .003;
        }""")
        page.locator('#minimap-button').click()
        expect(page.locator('#map-zone-title')).to_have_text('Xích Phong Sa Mạc')
        colors = page.locator('#map-overview').evaluate("""canvas => {
          const ctx = canvas.getContext('2d');
          return new Set([230, 320, 410, 500, 590].map(x =>
            Array.from(ctx.getImageData(x, 240, 1, 1).data).join(',')
          )).size;
        }""")
        assert colors > 1, 'Bản đồ Xích Phong chưa có địa hình'
        page.locator('#map-dialog .hud-dialog-close').click()
    finally:
        page.set_viewport_size(viewport)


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
    expect(page.locator('#hero-stamina-value')).to_have_text('80 / 100')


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
            page.wait_for_function(
                "message => document.querySelector('#combat-status').textContent === message",
                arg='Lướt · ' + label,
            )
        finally:
            page.evaluate(set_keys, ['keyup', keys])
        expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
        expect(page.locator('#dash')).not_to_have_class(COOLDOWN)


@contextmanager
def desert_spawn(page, x, y):
    def spawn_at_point(route):
        response = route.fetch()
        layout = response.text()
        layout, count = re.subn(r'^export const spawn=.*?;', f'export const spawn=[{x},{y}];',
                                layout, count=1, flags=re.MULTILINE)
        assert count == 1
        route.fulfill(response=response, body=layout)

    route = '**/sa-mac/layout.js'
    page.route(route, spawn_at_point)
    try:
        yield
    finally:
        page.unroute(route, spawn_at_point)


def desert_shore_sword(page, url):
    with desert_spawn(page, 1240, 1172):
        page.goto(url + '?shore=1#sa-mac')
        ready(page, 'sa-mac')
        page.keyboard.down('KeyW')
        try:
            expect(page.locator('#journey-zone')).to_have_text('Ốc đảo Thanh Tuyền')
            page.wait_for_function('window.heroDraws > 8')
            page.keyboard.press('KeyJ')
            page.wait_for_function('window.waterSwordParticles > 0')
        finally:
            page.keyboard.up('KeyW')
        expect(page.locator('#combat-status')).to_have_text('Xích Phong Sa Mạc')
        expect(page.locator('#load-error')).to_be_hidden()


def desert_cliff_layer(page, url):
    cases = [
        (1164, 969, '1081,971', ['wall', 'hero']),
        (1528, 1072, '1593,1075', ['wall', 'hero']),
        (1331, 784, '1335,874', ['hero', 'wall']),
    ]
    for x, y, wall, expected in cases:
        with desert_spawn(page, x, y):
            page.goto(f'{url}?cliff={x},{y}#sa-mac')
            ready(page, 'sa-mac')
            page.wait_for_function("(wall) => desertLayers.includes(wall) && desertLayers.includes('hero')", arg=wall)
            layers = page.evaluate("(wall) => desertLayers.filter(layer => layer === 'hero' || layer === wall)"
                                   ".map(layer => layer === wall ? 'wall' : layer)", wall)
            assert [layer for layer, _ in groupby(layers)] == expected, (x, y, layers)


def desert_gate_collision(page, url):
    for x in (720, 932):
        with desert_spawn(page, x, 1020):
            page.goto(f'{url}?gate={x}#sa-mac')
            ready(page, 'sa-mac')
            page.keyboard.down('KeyW')
            try:
                page.wait_for_function('desertHero?.y < 1000')
                page.wait_for_timeout(240)
                assert page.evaluate('desertHero.y') >= 995
                page.keyboard.press('Shift')
                expect(page.locator('#dash')).to_have_class(COOLDOWN)
                expect(page.locator('#dash')).not_to_have_class(COOLDOWN)
                assert page.evaluate('desertHero.y') >= 995
            finally:
                page.keyboard.up('KeyW')

    for x in (807, 849, 891):
        with desert_spawn(page, x, 1020):
            page.goto(f'{url}?arch={x}#sa-mac')
            ready(page, 'sa-mac')
            page.keyboard.down('KeyW')
            try:
                page.wait_for_function('desertHero?.y < 940')
            finally:
                page.keyboard.up('KeyW')
            expect(page.locator('#load-error')).to_be_hidden()


def desert_oasis_layers(page, url):
    with desert_spawn(page, 1032, 1068):
        page.goto(f'{url}?oasis=west-bank#sa-mac')
        ready(page, 'sa-mac')
        page.wait_for_function("desertLayers.includes('1081,971') && desertLayers.includes('bank')")
        assert page.evaluate("desertLayers.indexOf('1081,971') < desertLayers.indexOf('bank')")
    for x, y in [(1303, 930), (1405, 973)]:
        with desert_spawn(page, x, y):
            page.goto(f'{url}?oasis={x},{y}#sa-mac')
            ready(page, 'sa-mac')
            assert page.evaluate("desertLayers.indexOf('hero') < desertLayers.indexOf('bank')")
            page.keyboard.press('KeyD')
            page.keyboard.press('KeyJ')
            page.wait_for_function("desertLayers.includes('sand-trace')")
            assert page.evaluate("""() => {
              const trace=desertLayers.indexOf('sand-trace');
              return trace<desertLayers.indexOf('ground') && trace<desertLayers.indexOf('bank');
            }""")


def desert_monument(page, url):
    with desert_spawn(page, 849, 1040):
        page.goto(f'{url}?court=thach-phat#sa-mac')
        ready(page, 'sa-mac')
        page.keyboard.down('KeyW')
        try:
            page.wait_for_function('desertHero?.y < 470')
            page.wait_for_function('Math.abs(desertCamera.f) < 1')
            assert page.evaluate('desertHero.y') >= 464
        finally:
            page.keyboard.up('KeyW')
        expect(page.locator('#journey-zone')).to_have_text('Thạch Phật Xích Phong')
        page.keyboard.down('KeyS')
        try:
            page.wait_for_function('desertHero?.y > 508')
        finally:
            page.keyboard.up('KeyS')
        page.keyboard.down('KeyD')
        try:
            page.wait_for_function('desertHero?.x > 930')
        finally:
            page.keyboard.up('KeyD')
        expect(page.locator('#interact')).to_be_visible()
        page.keyboard.press('KeyE')
        expect(page.locator('#journey-speech')).to_contain_text('tạc thẳng vào vách núi')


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
                cultivation_hud(desktop_page)
                navigation_hud(desktop_page)
                desktop(desktop_page, url)
                snow_encounter(desktop_page, url)
                boss_hud(desktop_page, url)
                snow_expansion(desktop_page, url)
                courtyard_sword_pose(desktop_page, url)
                desert_hud(desktop_page)
                desert_shore_sword(desktop_page, url)
                desert_cliff_layer(desktop_page, url)
                desert_gate_collision(desktop_page, url)
                desert_oasis_layers(desktop_page, url)
                desert_monument(desktop_page, url)
                touch(touch_page, url)
                startup_errors(browser, url)
                browser.close()
        finally:
            server.shutdown()
            worker.join()
    assert not failures, failures
    print('Hai map hoạt động. Võ Quán đã kiểm tra chém và lướt đủ bốn hướng chéo.')
    print('Hồ có diện tích gấp đôi và tách khỏi sông. Có thể trượt từ hồ tới chân thác.')


if __name__ == '__main__':
    main()
