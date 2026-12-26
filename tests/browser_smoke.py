import os
import re
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import combinations, groupby
from math import atan2, hypot, pi
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
COOLDOWN = re.compile(r'\bcooldown\b')
OBSERVE_CANVAS = """() => {
  const cloudFrames = new WeakSet();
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
    const cloud = image.src?.includes('/characters/thanh-van/') && !image.src.includes('ride-288');
    if (cloud && !this.canvas.id) cloudFrames.add(this.canvas);
    const cached = cloudFrames.has(image);
    if (this.canvas.id === 'world' && (cached || cloud || image.src?.endsWith('/hero.png') ||
        image.src?.endsWith('/thanh-van-di-bo.webp') || image.dataset?.atlas === 'hero')) {
      const {a,d,e,f} = this.getTransform();
      // Cached frames are drawn from their upper-left corner. Recover the foot anchor.
      const x = cached ? e+a*image.width/2 : e;
      const y = cached ? f+d*image.height*294/336 : f;
      window.heroPosition = {x, y};
      window.heroDraws = (window.heroDraws ?? 0) + 1;
      window.desertLayers?.push('hero');
      if (window.desertCamera) {
        const camera = window.desertCamera;
        window.desertHero = {x:(x-camera.e)/camera.a, y:(y-camera.f)/camera.d};
      }
      if ((cloud || cached || image.dataset?.atlas === 'hero') && window.snowCamera) {
        const camera = window.snowCamera;
        window.snowHero = {x: x/camera.scale+camera.x, y: y/camera.scale+camera.y};
      }
      if (window.courtyardCamera) {
        const {x: cx, y: cy, scale} = window.courtyardCamera;
        window.courtyardHero = {x: x/scale+cx, y: y/scale+cy};
      }
    }
    if (this.canvas.id === 'world' && image.dataset?.map === 'rung-tuyet' && args.length === 8) {
      const density = Number(image.dataset.sceneryScale);
      window.snowCamera = {x: args[0]/density, y: args[1]/density, width: args[6], height: args[7],
                           scale:this.getTransform().a*args[6]*density/args[2]};
    }
    if (this.canvas.id === 'world' && image.dataset?.map === 'khe-truc' && args.length === 8) {
      const [x,y,w,h,dx,dy,dw,dh] = args;
      const {a:scale,e,f} = this.getTransform();
      window.courtyardCamera = {x:-e/scale,y:-f/scale,scale};
      window.courtyardVisible = x>=0 && y>=0 && x+w<=image.width && y+h<=image.height &&
        dx===x && dy===y && dw===w && dh===h && Number.isInteger(e) && Number.isInteger(f) &&
        x*scale+e<=.001 && y*scale+f<=.001 &&
        (x+w)*scale+e>=this.canvas.width-.001 && (y+h)*scale+f>=this.canvas.height-.001;
    }
    if (this.canvas.id === 'world' && /kiem-khach-(di-cheo|chem-cheo)/.test(image.src ?? '')) {
      const diagonal = image.src.includes('di-cheo') ? 'walk' : 'strike';
      (window.diagonalDraws ??= {})[diagonal] = true;
    }
    if (this.canvas.id === 'world' && image.dataset?.atlas === 'hero-diagonal-idle') {
      window.diagonalIdleRow = args[1] / args[3];
    }
    if (this.canvas.id === 'world' && image.dataset?.atlas?.startsWith('hero-sword:')) {
      window.worldSword = {id: image.dataset.atlas.slice('hero-sword:'.length), source: image.src ?? null};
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
  const auraColors = {
    fill: {'#ffd369': 'hoang-ha-weapon', '#a7e7ff': 'hoang-thuong-weapon', '#d2a3ff': 'hoang-cuc-weapon'},
    stroke: {'#80e8bd': 'hoang-trung-weapon'}
  };
  for (const [operation, colors] of Object.entries(auraColors)) {
    const draw = CanvasRenderingContext2D.prototype[operation];
    CanvasRenderingContext2D.prototype[operation] = function (...args) {
      const weapon = colors[this[`${operation}Style`]];
      if (this.canvas.id === 'world' && weapon) {
        const auras = window.worldSwordAuras ??= new Map();
        const layers = auras.get(weapon) ?? new Set();
        layers.add(window.worldSword?.source === null ? 'overlay' : 'icon');
        auras.set(weapon, layers);
      }
      return draw.apply(this, args);
    };
  }
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


class BrowserTestServer(ThreadingHTTPServer):
    # Chromium opens several asset connections together when a map reloads.
    request_queue_size = 64


def ready(page, id, *, timeout=25000):
    expect(page.locator(f'[data-map="{id}"]')).to_have_attribute('aria-pressed', 'true', timeout=timeout)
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


def astrolabe_motion(page, url):
    # The one-second mark is a facet crossing. Sample four crystal poses
    # within one metalwork frame so the moving hoops cannot hide a stall.
    motion = page.evaluate("""async url => {
      const {drawAstrolabe}=await import(new URL('src/maps/tong-mon/astrolabe-art.js',url));
      const {moonPitch}=await import(new URL('src/maps/tong-mon/moon-layout.js',url));
      const image=document.createElement('canvas');
      image.width=96;image.height=162;
      const ctx=image.getContext('2d',{willReadFrequently:true});
      ctx.setTransform(3,0,0,3,48,81);
      const origin={x:0,y:101*Math.sqrt(1-moonPitch**2)};
      function sample(t,reduced=false) {
        ctx.clearRect(-16,-27,32,54);
        drawAstrolabe(ctx,origin,t,reduced);
        return ctx.getImageData(0,0,96,162).data;
      }
      const delta=(a,b)=>a.reduce((sum,value,i)=>sum+Math.abs(value-b[i]),0);
      const frames=[0,1,2,3].map(i=>sample(1+i/120));
      const steps=frames.slice(1).map((frame,i)=>delta(frame,frames[i]));
      return {steps,reduced:delta(sample(1,true),sample(12,true))};
    }""", url)
    steps = motion['steps']
    assert min(steps) > 0 and max(steps) < 4 * min(steps), steps
    assert motion['reduced'] == 0


def tong_mon_start(page, url):
    page.goto(url)
    ready(page, 'tong-mon')
    astrolabe_motion(page, url)
    expect(page.locator('#journey-zone')).to_have_text('Sơn môn')
    expect(page.locator('#journey-main-title')).to_have_text('Lễ thức tỉnh Linh căn')
    expect(page.locator('#journey .hud-quest-side')).to_be_hidden()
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
    expect(page.locator('#hero-path')).to_have_text('Đệ tử tập sự')
    expect(page.locator('#hero-realm')).to_have_text('Phàm Nhân')
    expect(page.locator('#hero-power')).to_have_text('100')
    expect(page.locator('#progression-debug-button')).to_be_hidden()
    expect(page.locator('#hud-power-notice')).to_be_hidden()
    expect(page.locator('#hero-health-value')).to_have_text('100 / 100')
    expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
    expect(page.locator('#hero-stamina-value')).to_have_text('100 / 100')
    expect(page.locator('.hud-hotbar .hud-slot')).to_have_count(8)
    expect(page.locator('.hud-hotbar button')).to_have_count(1)
    expect(page.locator('#cultivation-progress-value')).to_have_text('0%')
    expect(page.locator('#cultivation-progress')).to_have_attribute('aria-valuetext', '0%')
    expect(page.locator('.hud-cultivation-readout')).to_have_text('0%')


def tong_mon_awakening(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    tracker = page.locator('#journey-objective')
    title = page.locator('#journey-main-title')
    notice = page.locator('#awakening-notice')
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        expect(page.locator('.training-pointer')).to_be_visible()
        expect(tracker).to_have_class(re.compile(r'training-highlight'))
        expect(page.locator('.training-spotlight')).to_have_css('box-shadow', re.compile(r'rgba'))
        page.locator('#minimap-button').evaluate('button => button.click()')
        expect(page.locator('#map-dialog')).to_be_hidden()
        page.keyboard.press('Escape')
        expect(page.locator('.training-pointer')).to_be_visible()
        tracker.click()
        expect(page.locator('#journey-route-status')).to_contain_text('Đã đến', timeout=20000)
        escort_confirm = page.locator('#npc-quest-dialog[open]').get_by_role('button', name='Đã hiểu')
        expect(escort_confirm).to_have_class(re.compile(r'training-highlight'),timeout=20000)
        escort_confirm.click()
        tracker.click()
        expect(page.locator('#interact-label')).to_have_text('Đá Thử Linh', timeout=25000)
        expect(page.locator('#journey-route-status')).to_contain_text('Đã đến', timeout=25000)
        expect(page.locator('#interact')).to_have_class(re.compile(r'training-highlight'))
        page.evaluate("""() => {
            window.trainingMovementKeys = [];
            window.addEventListener('keydown', event => window.trainingMovementKeys.push(event.code));
        }""")
        page.keyboard.press('KeyD')
        page.keyboard.press('ArrowUp')
        assert page.evaluate('trainingMovementKeys') == []
        for selector, button in (('#world', 2), ('[data-key="ArrowRight"]', 0)):
            assert page.locator(selector).evaluate("""(element, button) =>
                !element.dispatchEvent(new PointerEvent('pointerdown', {
                  bubbles: true, cancelable: true, button, pointerType: button === 2 ? 'mouse' : 'touch'
                }))""", button)
        page.locator('#minimap-button').evaluate('button => button.click()')
        expect(page.locator('#map-dialog')).to_be_hidden()
        page.keyboard.press('KeyE')
        roots = page.locator('#feature-dialog [data-hud-panel="spirit-roots"]')
        expect(roots.locator('[data-spirit-root-option]')).to_have_count(5)
        expect(roots.locator('[data-select-training-root]')).to_be_disabled()
        roots.locator('[data-spirit-root-option=thuy]').click()
        roots.get_by_role('button',name='Xác nhận chọn Thủy').click()
        expect(notice.get_by_role('status')).to_have_text('Đã thức tỉnh Linh căn', timeout=10000)
        expect(notice.locator('li small').first).to_be_visible()
        assert page.evaluate("JSON.parse(localStorage.getItem('luyen-kiem:spirit-roots:v1:thanh-van'))") == {
            'awakened': True, 'rootIds': ['thuy'], 'primaryId': 'thuy',
        }
        expect(page.locator('.training-overlay')).to_be_hidden()
        notice.get_by_role('button', name='Tiếp tục').click()
        expect(page.locator('#npc-quest-dialog')).to_be_hidden()
        expect(title).to_have_text('Học Pháp quyết vận công')
        tracker.click()
        page.locator('#npc-quest-dialog[open]').get_by_role('button', name='Học pháp quyết').click(timeout=20000)
        expect(title).to_have_text('Chọn hệ dẫn khí')
        tracker.click()
        page.locator('#feature-dialog[open] [data-select-training-root]').click()
        expect(title).to_have_text('Tìm đường tới Sân Kiếm')
        page.locator('#feature-dialog .hud-dialog-close').click()
        tracker.click()
        expect(page.locator('#map-dialog[open] #training-yard-marker')).to_be_visible()
        expect(title).to_have_text('Tìm đường tới Sân Kiếm')
        page.locator('#training-yard-marker').click()
        expect(title).to_have_text('Nhận kiếm tập', timeout=30000)
    finally:
        page.close()


def mandatory_cultivation_hud(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
      localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'pham-nhan',
        cultivation:{initiation:{learned:true,element:'kim'}},journeys:{'tong-mon':{shownStone:true},'chuong-1':{flags:['lesson-channel-root','lesson-map-yard'],work:[]}}}));
    })()""")
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        title = page.locator('#journey-main-title')
        expect(title).to_have_text('Nhận kiếm tập')
        page.locator('#open-cultivation-hud').click()
        page.locator('#quiet-seat-dialog [data-practice-toggle]').click()
        seat = page.locator('#quiet-seat-dialog')
        expect(seat.locator('[data-practice-source]')).to_contain_text('0,001%')
        expect(seat.locator('[data-practice-stone]')).to_be_hidden()
        expect(seat.locator('[data-practice-percent]')).to_have_text('0%')
        seat.get_by_role('button', name='Dừng vận công').click()
        expect(title).to_have_text('Nhận kiếm tập')
    finally:
        page.close()


def alchemy_separate_from_cultivation(browser, url, captures=None):
    page = browser.new_page(viewport={'width':1280,'height':800}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim','moc']}));
      localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'luyen-khi-1',
        cultivation:{progress:1,initiation:{learned:true,element:'kim',rootProgress:{kim:1,moc:1},
          alchemy:{materials:{herb:1,core:1},pills:{'so-ky':3}}}}}));
    })()""")
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon', timeout=20000)
        page.locator('#open-cultivation-hud').click()
        seat = page.locator('#quiet-seat-dialog')
        expect(seat.locator('[data-practice-pill]')).to_contain_text('(3/2)')
        expect(seat.get_by_role('button', name='Luyện đan')).to_have_count(0)
        expect(seat.get_by_role('button', name='Hái linh thảo')).to_have_count(0)
        seat.locator('.hud-dialog-close').click()

        page.locator('#hud-shortcuts [data-hud-page="alchemy"]').click()
        feature = page.locator('#feature-dialog')
        expect(feature.get_by_role('heading', name='Đan Phòng')).to_be_visible()
        panel = feature.locator('[data-hud-panel="alchemy"]')
        expect(panel.locator('[data-alchemy-recipe="so-ky"]')).to_have_attribute('aria-pressed','true')
        expect(panel.locator('[data-alchemy-product]')).to_have_attribute('src',re.compile(r'/so-ky\.png$'))
        expect(panel.locator('[data-alchemy-ingredients] img')).to_have_count(2)
        panel.locator('[data-alchemy-recipe="truc-co"]').click()
        expect(panel.locator('[data-alchemy-product]')).to_have_attribute('src',re.compile(r'/truc-co\.png$'))
        expect(panel.get_by_role('button',name='Luyện đan',exact=True)).to_be_disabled()
        if captures:
            page.screenshot(path=str(captures / 'truc-co-dan.png'))
        panel.locator('[data-alchemy-recipe="so-ky"]').click()
        if captures:
            page.screenshot(path=str(captures / 'dan-phong-rieng.png'))
        panel.get_by_role('button', name='Luyện đan', exact=True).click()
        expect(panel.locator('[data-alchemy-status]')).to_have_text('Luyện đan thành công.')
        expect(panel.locator('[data-alchemy-owned]')).to_contain_text('4')
        feature.locator('.hud-dialog-close').click()

        page.locator('#open-cultivation-hud').click()
        expect(seat.locator('[data-practice-pill]')).to_contain_text('(4/2)')
        if captures:
            page.screenshot(path=str(captures / 'tu-vi-dung-dan.png'))
        seat.get_by_role('button', name='Lên tầng 2', exact=True).click()
        expect(seat.locator('#cultivation-result')).to_contain_text('lên tầng 2 thành công')
        expect(seat.locator('[data-practice-pill]')).to_contain_text('(2/3)')
    finally:
        page.close()


def mandatory_forge_booster(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    page.add_init_script("""(() => {
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
      localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'pham-nhan',
        cultivation:{initiation:{learned:true,element:'kim'}},
        journeys:{'tong-mon':{shownStone:true},'chuong-1':{flags:[
          'lesson-channel-root','lesson-map-yard','lesson-receive-sword','lesson-equip',
          'lesson-sword','lesson-dash','lesson-jump','lesson-smith-supplies'
        ],work:[]}},
        equipment:{materials:{hide:8,'tung-moc-chi-tuy':2}}
      }));
    })()""")
    try:
        page.goto(url + '#tong-mon')
        title = page.locator('#journey-main-title')
        expect(title).to_have_text('Rèn áo giáp đầu tiên', timeout=25000)
        page.locator('#journey-objective').click()
        panel = page.locator('#feature-dialog [data-hud-panel="craft"]')
        recipe = panel.locator('[data-forge-select="hoang-tung-moc-armor"]')
        recipe.click()
        booster = panel.locator('[data-forge-booster]')
        expect(booster).to_have_class(re.compile(r'training-highlight'))
        expect(panel.locator('[data-forge-chance]')).to_have_text('90%')
        booster.click()
        expect(booster).to_be_checked()
        expect(panel.locator('[data-forge-chance]')).to_have_text('100%')
        craft = panel.locator('[data-equipment-recipe]')
        expect(craft).to_have_class(re.compile(r'training-highlight'))
        craft.click()
        panel.locator('[data-forge-collect]').click(timeout=12000)
        expect(title).to_have_text('Mặc áo giáp vừa rèn')
    finally:
        page.close()


def linh_tri_quest(browser, url):
    page = browser.new_page(viewport={'width':1280,'height':720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      const key = 'luyen-kiem:journey:v1:thanh-van';
      if (localStorage.getItem(key)) return;
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim','moc']}));
      localStorage.setItem(key, JSON.stringify({tier:'pham-nhan',currency:{linhThach:2},
        cultivation:{progress:0,initiation:{learned:true,element:'kim'}},
        location:{map:'tong-mon',x:874,y:1547},
        journeys:{'tong-mon':{shownStone:true},'chuong-1':{flags:['lesson-wear-forged','lesson-channel-root','lesson-map-yard'],forgeItem:'hoang-ha-armor',work:[]}},
        equipment:{inventory:['hoang-ha-armor'],equipped:{armor:'hoang-ha-armor'}}}));
    })()""")
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon', timeout=20000)
        expect(page.locator('#journey-main-title')).to_have_text('Kiểm tra Phòng ngự')
        page.locator('#journey-objective').click()
        sheet = page.locator('#feature-dialog[open]')
        expect(sheet.locator('[data-defense-comparison]')).to_contain_text('khi mặc áo')
        expect(page.locator('#journey-main-title')).to_have_text('Kiểm tra Phòng ngự')
        sheet.locator('[data-confirm-defense]').click()
        expect(page.locator('#journey-main-title')).to_have_text('Hái Linh thảo')
        sheet.locator('.hud-dialog-close').click()
        page.locator('#journey-objective').click()
        expect(page.locator('#interact-label')).to_have_text('Hái Linh thảo',timeout=35000)
        page.locator('#interact').click()
        expect(page.locator('#journey-main-title')).to_have_text('Luyện Nhập Môn Đan')
        page.locator('#journey-objective').click()
        expect(sheet.get_by_role('heading',name='Đan Phòng')).to_be_visible()
        sheet.locator('[data-alchemy-brew]').click()
        expect(sheet.locator('[data-alchemy-status]')).to_have_text('Luyện đan thành công.')
        expect(page.locator('#journey-main-title')).to_have_text('Đến Linh Trì')
        sheet.locator('.hud-dialog-close').click()
        page.goto(url + '#tieu-vu')
        ready(page, 'tieu-vu', timeout=20000)
        expect(page.locator('#journey-main-title')).to_have_text('Tiến lên Luyện Khí tầng 1')
        expect(page.locator('#interact-label')).to_have_text('Xuống Linh Trì')
        page.locator('#interact').click()
        seat = page.locator('#quiet-seat-dialog')
        expect(seat.locator('[data-practice-percent]')).to_have_text('0%')
        expect(page.locator('#hero-realm')).to_have_text('Phàm Nhân')
        seat.get_by_role('button', name='Dùng Nhập Môn Đan').click()
        expect(page.locator('#hero-realm')).to_have_text('Luyện Khí Sơ kỳ · tầng 1')
        expect(page.locator('#quiet-seat-dialog #cultivation-result')).to_contain_text('thành công')
        expect(page.locator('#journey-main-title')).to_have_text('Gõ cọc theo hồi chuông')
    finally:
        page.close()


def chapter_quest_dialogues_and_journal(browser, url):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                            reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      const journey = 'luyen-kiem:journey:v1:thanh-van';
      if (localStorage.getItem(journey)) return;
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
      localStorage.setItem(journey, JSON.stringify({tier:'luyen-khi-2',cultivation:{initiation:{learned:true, practiced:true, element:'kim'}}, journeys:{'tong-mon':{drilled:true, elder:true, library:true,
        trialReady:true, warden:true, sealed:true}, 'chuong-1':{flags:['drill'], essence:9, work:[]}}}));
    })()""")
    journal = page.locator('[data-hud-panel="quests"]')
    dialogue = page.locator('#npc-quest-dialog')
    main_card = page.locator('#journey .hud-quest-main')
    side_card = page.locator('#journey .hud-quest-side')
    main_title = main_card.locator('#journey-main-title')
    main_progress = main_card.locator('#journey-main-progress')
    side_objective = side_card.locator('#journey-side-objective')
    work = lambda: page.evaluate("JSON.parse(localStorage.getItem('luyen-kiem:journey:v1:thanh-van')).journeys['chuong-1'].work")

    def open_journal():
        page.locator('#journey [data-open-chapter-journal]').click()
        expect(journal).to_be_visible()

    def arrive_at_escort():
        expect(journal).to_be_hidden()
        expect(page.locator('#journey-route-status')).to_have_text('Đã đến · Dấu giày dưới Sơn Môn', timeout=10000)
        expect(dialogue).to_be_visible()
        expect(dialogue.get_by_role('heading', name='Dấu giày dưới Sơn Môn')).to_be_visible()

    try:
        page.goto(url + '#rung-tuyet')
        ready(page, 'rung-tuyet')
        expect(main_card.get_by_text('Tùy chọn', exact=True)).to_be_visible()
        expect(side_card.get_by_text('Nhiệm vụ phụ', exact=True)).to_be_visible()
        expect(main_title).to_have_text('Bí kíp và thanh kỹ năng')
        expect(side_objective).to_contain_text('Dấu chân dưới băng')
        open_journal()
        expect(journal.get_by_role('heading', name='Nhiệm vụ chính')).to_be_visible()
        expect(journal.get_by_role('heading', name='Nhiệm vụ phụ')).to_be_visible()
        journal.get_by_role('button', name='Phụ', exact=True).click()
        expect(journal.get_by_role('heading', name='Nhiệm vụ chính')).to_be_hidden()
        expect(journal.get_by_role('button', name='Dẫn đường tới Dấu giày dưới Sơn Môn')).to_contain_text('Có thể nhận')
        page.keyboard.press('Escape')
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        side_objective.tap()
        arrive_at_escort()
        expect(page).to_have_url(re.compile(r'#tong-mon$'))
        expect(dialogue.locator('[data-quest-dialogue-reward]')).to_contain_text('Linh thạch')
        assert work() == []
        dialogue.get_by_role('button', name='Nhận nhiệm vụ').click()
        assert work() == ['accepted/gate-errand/2']
        expect(main_title).to_have_text('Bí kíp và thanh kỹ năng')
        expect(main_progress).to_be_hidden()
        expect(side_objective).to_contain_text('Dấu giày dưới Sơn Môn')

        page.reload()
        ready(page, 'tong-mon')
        open_journal()
        journal.get_by_role('button', name='Phụ', exact=True).click()
        expect(journal.get_by_role('button', name='Dẫn đường tới Dấu giày dưới Sơn Môn')).to_contain_text('Đang tiến hành')
        page.keyboard.press('Escape')
        expect(journal).to_be_hidden()
        expect(side_objective).to_contain_text('Dấu giày dưới Sơn Môn')
        expect(side_objective).to_contain_text('Đang thực hiện')
        side_objective.tap()
        arrive_at_escort()
        expect(dialogue.locator('[data-quest-dialogue-status]')).to_have_text('Báo cáo nhiệm vụ')
        dialogue.get_by_role('button', name='Hoàn thành', exact=True).click()
        assert work() == ['gate-errand/2']
        expect(main_title).to_have_text('Bí kíp và thanh kỹ năng')
        expect(main_progress).to_be_hidden()
        assert page.evaluate("JSON.parse(localStorage.getItem('luyen-kiem:journey:v1:thanh-van')).currency.linhThach") == 8
        expect(side_objective).to_contain_text('Một chiêu trên sân gỗ')
        open_journal()
        journal.get_by_role('button', name='Đã xong', exact=True).click()
        expect(journal.get_by_text('Dấu giày dưới Sơn Môn', exact=True)).to_be_visible()
        assert journal.evaluate('node => node.scrollWidth <= node.clientWidth')
    finally:
        page.close()


def snow_loads_with_cached_sword_environment(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
      localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'luyen-khi-2',cultivation:{initiation:{learned:true, practiced:true, element:'kim'}},
        journeys:{'tong-mon':{sealed:true}, 'chuong-1':{flags:['drill'], essence:0, work:[]}}}));
    })()""")
    source = (ROOT / 'src/effects/sword-environment.js').read_text()
    legacy, removed = re.subn(r'^export \{drawSwordWake\};\n', '', source, flags=re.MULTILINE)
    assert removed == 1
    requests = []

    def old_environment(route):
        requests.append(route.request.url)
        route.fulfill(body=legacy, content_type='text/javascript')

    try:
        page.route('**/src/effects/sword-environment.js', old_environment)
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        assert len(requests) == 1
        choose_map(page, 'rung-tuyet')
        ready(page, 'rung-tuyet')
        assert len(requests) == 1
    finally:
        page.close()


def chapter_snow_patrol(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      const key = 'luyen-kiem:journey:v1:thanh-van';
      if (localStorage.getItem(key)) return;
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
      localStorage.setItem(key, JSON.stringify({tier:'luyen-khi-2',cultivation:{initiation:{learned:true, practiced:true, element:'kim'}},journeys:{'tong-mon':{sealed:true},
        'chuong-1':{flags:['drill'], essence:0, work:[]}}}));
    })()""")
    try:
        page.goto(url + '#rung-tuyet')
        ready(page, 'rung-tuyet')
        expect(page.locator('#journey-objective')).to_contain_text('Bí kíp và thanh kỹ năng')
        page.locator('#journey [data-open-chapter-journal]').click()
        journal = page.locator('[data-hud-panel="quests"]')
        expect(journal).to_be_visible()
        expect(journal.get_by_text('Giữ mốc tuần', exact=True)).to_have_count(0)
    finally:
        page.close()


def chapter_route_retries_map_downloads(browser, url):
    image_path = re.compile(r'/assets/maps/tong-mon/ngan-nguyet-linh-thu\.webp(?:\?|$)')
    cases = [(image_path, 1),
             ('**/src/maps/tong-mon/map.js', 1),
             (image_path, 2)]
    for resource, failures in cases:
        page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
        page.add_init_script(f'({OBSERVE_CANVAS})()')
        page.add_init_script("""(() => {
          localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
          localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'luyen-khi-1',
            cultivation:{initiation:{learned:true, practiced:true, element:'kim'}}, journeys:{'tong-mon':{sealed:true},
            'chuong-1':{flags:['drill','lesson-retreat-entrance','lesson-retreat-practice'], essence:9, work:[]}}}));
        })()""")
        requests = []

        def interrupt_download(route):
            requests.append(route.request.url)
            if len(requests) <= failures:
                route.abort('connectionreset')
            else:
                route.continue_()

        try:
            page.route(resource, interrupt_download)
            page.goto(url + '#rung-tuyet')
            ready(page, 'rung-tuyet')
            page.locator('#journey-side-objective').click()
            error = page.locator('#load-error')
            if failures == 2:
                expect(error).to_contain_text('Chưa thể tải Tông Môn')
                expect(error).to_contain_text('Không tải được ảnh ngan-nguyet-linh-thu.webp')
                expect(page.locator('[data-map="rung-tuyet"]')).to_have_attribute('aria-pressed', 'true')
                expect(page.locator('#world')).not_to_have_attribute('aria-busy', 'true')
                error.get_by_role('button', name='Thử lại').click()
            ready(page, 'tong-mon')
            expect(page.locator('#journey-route-status')).to_have_text('Đã đến · Dấu giày dưới Sơn Môn', timeout=10000)
            expect(page.locator('#npc-quest-dialog').get_by_role('heading', name='Dấu giày dưới Sơn Môn')).to_be_visible()
            assert len(requests) == failures + 1, requests
        finally:
            page.close()


def tong_mon_uses_loaded_images_if_explicit_decode_fails(browser, url):
    page = browser.new_page(viewport={'width': 940, 'height': 872}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    page.add_init_script("""(() => {
      window.mapDecodeFallbacks = 0;
      const decode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = function () {
        if (!new URL(this.src).pathname.endsWith('/tong-mon/ngan-nguyet-linh-thu.webp')) return decode.call(this);
        window.mapDecodeFallbacks++;
        return Promise.reject(new DOMException('Explicit decoding unavailable', 'EncodingError'));
      };
    })()""")
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        assert page.evaluate('mapDecodeFallbacks') == 1
        expect(page.locator('#journey-main-title')).to_have_text('Lễ thức tỉnh Linh căn')
    finally:
        page.close()


def after_initiation(page):
    page.add_init_script("""
      if (location.protocol.startsWith('http') && !sessionStorage.getItem('unlocked-fixture')) {
      sessionStorage.setItem('unlocked-fixture','1');
      localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true,rootIds:['kim']}));
      localStorage.setItem('luyen-kiem:journey:v1:thanh-van',JSON.stringify({
        tier:'luyen-khi-1',cultivation:{initiation:{learned:true,element:'kim'}},journeys:{'tong-mon':{sealed:true}}
      }));
    }""")
    page.reload()
    ready(page,'tong-mon')
    expect(page.locator('#hero-realm')).to_contain_text('Luyện Khí')


def tong_mon_starts_with_cached_engine_without_practice_path(browser, url):
    page = browser.new_page(viewport={'width': 940, 'height': 872}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    source = (ROOT / 'src/engine/game.js').read_text()
    legacy, removed = re.subn(r'^ +setPracticePath\(path\) \{[^\n]+\n', '', source, flags=re.MULTILINE)
    assert removed == 1
    engine = re.compile(r'/src/engine/game\.js(?:\?|$)')
    page.route(engine, lambda route: route.fulfill(body=legacy, content_type='text/javascript'))
    shell = page.locator('.game-shell')

    def select_talisman():
        page.locator('#hud-shortcuts [data-hud-page="skills"]').click()
        page.locator('[data-skill-path="talisman"]').click()
        page.locator('[data-talisman-toggle]').click()

    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        page.locator('#journey-objective').click()
        dialogue = page.locator('#npc-quest-dialog')
        expect(dialogue.get_by_role('button', name='Đã hiểu')).to_be_visible(timeout=10000)
        dialogue.get_by_role('button', name='Đóng hội thoại').click()

        after_initiation(page)
        select_talisman()
        expect(page.locator('#combat-status')).to_have_text('Tải lại trang để dùng bộ kỹ năng này.')
        expect(shell).not_to_have_attribute('data-talisman-mode', '')

        choose_map(page, 'rung-tuyet')
        ready(page, 'rung-tuyet')
        select_talisman()
        expect(shell).to_have_attribute('data-talisman-mode', '')
        choose_map(page, 'tong-mon')
        ready(page, 'tong-mon')
        expect(shell).not_to_have_attribute('data-talisman-mode', '')
        expect(page.get_by_role('button', name='Ô 1, Kiếm Khí')).to_be_visible()
    finally:
        page.close()


def chapter_route_recovers_after_map_error(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
    page.add_init_script(f'({OBSERVE_CANVAS})()')
    source = (ROOT / 'src/engine/game.js').read_text()
    frame = 'function frame(now, resumed = false, minPaintMs = 0, skipPaint = false) {'
    assert source.count(frame) == 1
    source = source.replace(frame, frame + "\n    if (window.failChapterMapFrame) {\n"
                            "      window.failChapterMapFrame = false;\n"
                            "      throw new Error('Temporary map frame failure');\n    }")
    page.route(re.compile(r'/src/engine/game\.js(?:\?|$)'),
               lambda route: route.fulfill(body=source, content_type='text/javascript'))
    try:
        page.goto(url + '#tong-mon')
        ready(page, 'tong-mon')
        page.evaluate('window.failChapterMapFrame = true')
        load_error = page.locator('#load-error')
        expect(load_error).to_contain_text('Trò chơi gặp lỗi')
        expect(load_error).to_be_visible()

        page.locator('#journey [data-open-chapter-journal]').click()
        page.get_by_role('button', name='Dẫn đường tới Lễ thức tỉnh Linh căn').click()
        expect(load_error).to_be_hidden()
        expect(page.locator('#feature-dialog')).to_be_hidden()
        expect(page.locator('#journey-route-status')).to_have_text('Đã đến · Lễ thức tỉnh Linh căn', timeout=10000)
        expect(page.locator('#npc-quest-dialog').get_by_role('button', name='Đã hiểu')).to_be_visible()
    finally:
        page.close()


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
        ('cultivation', 'Tu vi', 'cultivation', '0%'),
    ]:
        page.locator(f'#hud-shortcuts [data-hud-page="{key}"]').click()
        if key == 'cultivation':
            seat = page.locator('#quiet-seat-dialog')
            expect(seat).to_be_visible()
            expect(seat.locator('[data-practice-percent]')).to_have_text(value)
            seat.locator('.hud-dialog-close').click()
            continue
        expect(dialog).to_be_visible()
        expect(dialog.locator('#feature-heading')).to_have_text(title)
        panel = dialog.locator(f'[data-hud-panel="{key}"]')
        expect(panel.locator(f'[data-value="{field}"]')).to_have_text(value)
        if key == 'character':
            expect(panel.get_by_text('Tấn công', exact=True)).to_be_visible()
            for stat, expected in [('power', '100'), ('attack', '10'), ('defense', '3'), ('comboDamage', '15')]:
                expect(panel.locator(f'[data-value="{stat}"]')).to_have_text(expected)
        page.keyboard.press('KeyJ')
        expect(page.locator('#combo-count')).to_be_hidden()
        dialog.locator('.hud-dialog-close').click()
        expect(dialog).to_be_hidden()


def expect_skill_icon(icon, skill_id):
    expect(icon).to_be_visible()
    expect(icon).to_have_attribute('data-skill-icon', skill_id)
    assert icon.evaluate(r'''async (element, id) => {
      const source = getComputedStyle(element).backgroundImage.match(/^url\("([^"]+)"\)$/)?.[1];
      if (!source || !new URL(source).pathname.endsWith(`/assets/ui/skills/${id}.webp`)) return false;
      const image = new Image();
      image.src = source;
      await image.decode();
      return image.naturalWidth > 0 && image.naturalWidth === image.naturalHeight;
    }''', skill_id), skill_id


def spirit_roots_hud(page, url, touch=False):
    page.goto(url + ('?debug=1' if touch else '') + '#khe-truc')
    ready(page, 'khe-truc')

    def activate(locator):
        locator.tap() if touch else locator.click()

    feature = page.locator('#feature-dialog')
    admin = page.locator('#progression-debug-dialog')
    roots = feature.locator('[data-spirit-roots-panel]')
    choices = roots.locator('[data-spirit-root-option]:visible')
    owned = roots.locator('[data-spirit-root-option][data-owned="true"]:visible')
    badge = roots.locator('[data-spirit-roots-testing]')
    shortcuts = page.locator('#hud-shortcuts')
    shortcut = shortcuts.get_by_role('button', name='Linh căn', exact=True)
    expect(shortcut).to_have_attribute('data-hud-page', 'spirit-roots')
    expect(shortcuts.locator('button')).to_have_count(13)
    cultivation = shortcuts.locator('[data-hud-page="cultivation"]')
    close = feature.locator('.hud-dialog-close')
    select_root = admin.locator('#debug-spirit-root')

    if touch:
        viewport = page.viewport_size
        try:
            page.set_viewport_size({'width': 320, 'height': viewport['height']})
            assert shortcuts.evaluate("""nav => {
              const bounds = [...nav.querySelectorAll('button')].map(button => button.getBoundingClientRect());
              return bounds.every((box, index) =>
                box.left >= 0 && box.right <= window.innerWidth && box.width > 0 &&
                Math.abs(box.top - bounds[0].top) <= 1 &&
                (!index || box.left >= bounds[index - 1].right - 1));
            }"""), 'Chín nút HUD vừa một hàng ở 320 px'
        finally:
            page.set_viewport_size(viewport)

    def open_admin():
        if feature.is_visible():
            activate(close)
        if touch:
            activate(page.locator('#progression-debug-button'))
        else:
            expect(page.locator('#progression-debug-button')).to_be_hidden()
            activate(cultivation)
            seat = page.locator('#quiet-seat-dialog')
            expect(seat.get_by_role('heading', name='Tu Vi')).to_be_visible()
            expect(roots).to_be_hidden()
            activate(seat.locator('#open-progression-admin'))
        expect(admin).to_be_visible()

    activate(shortcut)
    expect(feature.locator('#feature-heading')).to_have_text('Linh căn')
    expect(roots).to_be_visible()
    expect(page.locator('#open-progression-admin')).to_be_hidden()
    for icon in (shortcut.locator('.hud-shortcut-icon'), feature.locator('#feature-icon')):
        assert icon.evaluate(r"""async element => {
          const source = getComputedStyle(element).backgroundImage.match(/url\("([^"]+spirit-roots-shortcut\.png)"\)/)?.[1];
          if (!source) return false;
          const image = new Image();
          image.src = source;
          await image.decode();
          return image.naturalWidth > 0;
        }"""), 'Icon Linh căn tải được'
    expect(roots).to_have_attribute('data-awakened', 'false')
    expect(badge).to_be_hidden()
    expect(choices).to_have_count(5)
    expect(owned).to_have_count(0)
    stage = roots.locator('.spirit-roots-stage')
    expect(stage).to_be_visible()
    assert stage.evaluate(r"""async element => {
      const source = [null, '::before', '::after']
        .map(pseudo => getComputedStyle(element, pseudo).backgroundImage)
        .join(' ')
        .match(/url\("([^"]+spirit-roots-sanctum\.webp)"\)/)?.[1];
      if (!source) return false;
      const image = new Image();
      image.src = source;
      await image.decode();
      return image.naturalWidth > 0;
    }"""), 'Ảnh điện Ngũ hành tải được'

    dormant_fire = roots.locator('[data-spirit-root-option="hoa"][data-owned="false"]')
    expect(dormant_fire).to_be_enabled()
    activate(dormant_fire)
    expect(dormant_fire).to_have_attribute('aria-pressed', 'true')
    expect(roots.locator('[data-spirit-root-name]')).to_contain_text('Hỏa')
    expect(roots.locator('[data-spirit-root-talent-description]')).to_be_visible()
    expect(roots.locator('[data-spirit-root-talent]')).to_have_text('Chích Tâm')
    expect(dormant_fire).to_have_attribute('data-root-rank', 'locked')
    expect(roots).to_have_attribute('data-awakened', 'false')
    expect(owned).to_have_count(0)
    open_admin()
    for root_id in ['kim', 'thuy']:
        select_root.select_option(root_id)
        activate(admin.locator('#debug-add-spirit-root'))
    expect(admin.locator('#debug-spirit-root-status')).to_contain_text('Kim')
    expect(admin.locator('#debug-spirit-root-status')).to_contain_text('Thủy')
    expect(admin.locator('#debug-add-spirit-root')).to_be_disabled()
    activate(admin.locator('#debug-close'))
    activate(shortcut)
    expect(roots).to_have_attribute('data-awakened', 'true')
    expect(badge).to_be_visible()
    expect(owned).to_have_count(2)
    kim = roots.locator('[data-spirit-root-option="kim"]')
    water = roots.locator('[data-spirit-root-option="thuy"]')
    activate(kim)
    expect(roots.locator('[data-spirit-root-name]')).to_contain_text('Kim')
    kim_talent = roots.locator('[data-spirit-root-talent]').inner_text()
    expect(kim).to_have_attribute('data-root-rank', 'primary')
    expect(roots.locator('[data-spirit-root-weight]')).to_contain_text('80%')
    activate(water)
    expect(roots.locator('[data-spirit-root-name]')).to_contain_text('Thủy')
    expect(roots.locator('[data-spirit-root-talent]')).not_to_have_text(kim_talent)
    expect(roots.locator('[data-spirit-root-talent-description]')).to_be_visible()
    expect(roots.locator('[data-spirit-root-talent-effect]')).to_be_visible()
    expect(water).to_have_attribute('data-root-rank', 'secondary')
    expect(roots.locator('[data-spirit-root-weight]')).to_contain_text('30%')
    activate(roots.locator('[data-select-primary-root]'))
    expect(kim).to_have_attribute('data-root-rank', 'secondary')
    expect(water).to_have_attribute('data-root-rank', 'primary')
    expect(roots.locator('[data-spirit-root-weight]')).to_contain_text('80%')
    assert feature.evaluate('element => element.scrollWidth <= element.clientWidth + 1')
    open_admin()
    activate(admin.locator('#debug-remove-spirit-root'))
    expect(admin.locator('#debug-spirit-root-status')).not_to_contain_text('Thủy')
    admin.locator('#debug-roll-spirit-roots').evaluate('button => {'
        'const random = Math.random; Math.random = () => .99999;'
        'try { button.click(); } finally { Math.random = random; } }')
    activate(admin.locator('#debug-close'))
    activate(shortcut)
    expect(owned).to_have_count(5)
    activate(close)
    activate(page.locator('#minimap-button'))
    activate(page.locator('[data-map="rung-tuyet"]'))
    ready(page, 'rung-tuyet')
    activate(shortcut)
    expect(owned).to_have_count(5)
    expect(badge).to_be_visible()
    open_admin()
    activate(admin.locator('#debug-reset-spirit-roots'))
    expect(admin.locator('#debug-reset-spirit-roots')).to_be_disabled()
    activate(admin.locator('#debug-close'))
    activate(shortcut)
    expect(roots).to_have_attribute('data-awakened', 'false')
    expect(badge).to_be_hidden()
    expect(choices).to_have_count(5)
    expect(owned).to_have_count(0)

    if not touch:
        key = 'luyen-kiem:spirit-roots:v1:thanh-van'
        assert page.evaluate('key => localStorage.getItem(key)', key) is None
        page.evaluate('key => localStorage.setItem(key, JSON.stringify({awakened:true, rootIds:["hoa","tho"]}))', key)
        try:
            page.reload()
            ready(page, 'rung-tuyet')
            activate(shortcut)
            expect(roots).to_have_attribute('data-awakened', 'true')
            for root_id in ('hoa', 'tho'):
                expect(roots.locator(f'[data-spirit-root-option="{root_id}"][data-owned="true"]')).to_be_visible()
            expect(badge).to_be_hidden()
            open_admin()
            select_root.select_option('kim')
            activate(admin.locator('#debug-add-spirit-root'))
            saved = page.evaluate('key => JSON.parse(localStorage.getItem(key))', key)
            assert saved == {'awakened': True, 'rootIds': ['hoa', 'tho']}
            page.reload()
            ready(page, 'rung-tuyet')
            activate(shortcut)
            expect(owned).to_have_count(2)
            expect(badge).to_be_hidden()
        finally:
            page.evaluate('key => localStorage.removeItem(key)', key)


def skills_hud(page, url, touch=False):
    page.goto(url + '?skills-check=1&debug=1#khe-truc')
    ready(page, 'khe-truc')

    def activate(locator):
        locator.tap() if touch else locator.click()

    dialog = page.locator('#feature-dialog')
    panel = dialog.locator('[data-hud-panel="skills"]')
    shortcut = page.locator('#hud-shortcuts [data-hud-page="skills"]')
    entries = panel.locator('[data-skill-entry]')
    activate(shortcut)
    expect(dialog).to_be_visible()
    expect(dialog.locator('#feature-heading')).to_have_text('Kỹ năng')
    expect(panel).to_be_visible()
    expect(panel.locator('[data-tree-grid] [data-tree-node]')).to_have_count(22)
    activate(panel.locator('[data-skills-page="book"]'))
    library_heading = panel.get_by_role('heading', name='Danh sách kỹ năng', exact=True)
    expect(library_heading).to_be_visible()
    expect(entries).to_have_count(22)
    skill = panel.locator('[data-skill-entry="kiem-khi"]')
    expect(skill).to_have_attribute('data-learned', 'true')
    activate(skill)
    expect(skill).to_have_attribute('aria-pressed', 'true')
    expect(panel.get_by_role('heading', name='Chi tiết kỹ năng', exact=True)).to_be_visible()
    expect(panel.locator('[data-skills-name]')).to_have_text('Kiếm Khí')
    description = panel.locator('[data-skills-description]')
    expect(description).to_be_visible()
    expect(description).to_have_text(
        'Nhấn liên tiếp 3 lần để nối ba thức kiếm. Giữ hướng để vừa di chuyển vừa chém. Khóa mục tiêu để đánh khi chạy ngang hoặc lùi.'
    )
    expect(panel.locator('.skills-combo')).to_be_visible()
    expect(panel.locator('[data-skill-stage-name]')).to_have_text(['Hoành Trảm', 'Nghịch Vũ', 'Xuyên Tuyết'])
    expect(panel.locator('[data-skill-stage-multiplier]')).to_have_text(['×0,36', '×0,48', '×0,64'])
    expect(panel.locator('[data-skill-stage-damage]')).to_have_text(['4', '5', '6'])
    damage_note = panel.locator('[data-skills-damage-note]')
    expect(damage_note).to_be_visible()
    expect(damage_note).to_have_text('Ước tính với mục tiêu có 0 phòng ngự.')
    for selector, value in [
        ('[data-skills-combo-damage]', '15'),
        ('[data-skills-qi-cost]', '0'),
        ('[data-skills-cooldown]', '0 giây'),
    ]:
        field = panel.locator(selector)
        expect(field).to_be_visible()
        expect(field).to_have_text(value)
    expect(panel.locator('[data-skills-edit]')).to_be_hidden()
    stage = panel.locator('.skills-stage')
    expect(stage).to_be_visible()
    assert stage.evaluate(r"""async element => {
      const source = getComputedStyle(element).backgroundImage.match(/url\("([^"]+skill-archive\.webp)"\)/)?.[1];
      if (!source) return false;
      const image = new Image();
      image.src = source;
      await image.decode();
      return image.naturalWidth > 0;
    }"""), 'Ảnh nền Bí kíp tải được'

    activate(panel.locator('[data-skills-page="build"]'))
    slots = panel.locator('[data-skill-slot]')
    expect(slots).to_have_count(8)
    expect(panel.locator('[data-skill-slot="1"]')).to_have_attribute('data-slot-state', 'fixed')
    for slot in range(2, 9):
        empty = panel.locator(f'[data-skill-slot="{slot}"]')
        expect(empty).to_have_attribute('data-slot-state', 'empty')
        expect(empty).to_be_enabled()
    for element in (dialog, panel, panel.locator('.skills-hotbar')):
        assert element.evaluate('element => element.scrollWidth <= element.clientWidth + 1')

    combo = page.locator('#combo-count')
    stamina = page.locator('#hero-stamina-value')
    if not touch:
        page.keyboard.press('Digit1')
        page.keyboard.press('Shift')
        expect(combo).to_be_hidden()
        expect(stamina).to_have_text('100 / 100')
    activate(dialog.locator('.hud-dialog-close'))
    expect(dialog).to_be_hidden()
    expect(page.locator('.hud-hotbar [data-cast-slot]')).to_have_count(1)
    if touch:
        activate(page.locator('#strike'))
    else:
        page.keyboard.press('Digit2')
        expect(combo).to_be_hidden()
        page.keyboard.press('Digit1')
    expect(combo).to_have_text('1/3')
    expect(combo).to_be_hidden()
    if touch:
        activate(page.locator('#dash'))
    else:
        page.keyboard.press('Shift')
    expect(stamina).to_have_text('80 / 100')
    expect(page.locator('#hero-qi-value')).to_have_text('60 / 60')
    expect(page.locator('#dash')).not_to_have_class(COOLDOWN)

    activate(page.locator('#hud-shortcuts [data-hud-page="cultivation"]'))
    activate(page.locator('#open-progression-admin'))
    admin = page.locator('#progression-debug-dialog')
    root_option = admin.locator('#debug-spirit-root')
    for root_id in ('hoa', 'thuy'):
        root_option.select_option(root_id)
        activate(admin.locator('#debug-add-spirit-root'))
    activate(admin.locator('#debug-close'))
    activate(shortcut)
    activate(panel.locator('[data-skills-page="book"]'))
    expect(entries).to_have_count(22)
    expect(skill).to_be_visible()
    for skill_id in (
        'kim-phong-tram', 'thanh-moc-hoi-nguyen', 'han-thuy-an', 'liet-hoa-chuong', 'thach-giap-quyet'
    ):
        expect(panel.locator(f'[data-skill-entry="{skill_id}"]')).to_have_count(0)
    expect(panel.locator('[data-skill-slot="2"]')).to_have_attribute('data-slot-state', 'empty')
    activate(dialog.locator('.hud-dialog-close'))
    expect(page.locator('[data-cast-slot="2"]')).to_have_count(0)

    roots_key = 'luyen-kiem:spirit-roots:v1:thanh-van'
    skills_key = 'luyen-kiem:skills:v1:thanh-van'
    journey_key = 'luyen-kiem:journey:v1:thanh-van'
    saved_keys = [roots_key, skills_key, journey_key]
    previous = page.evaluate('keys => keys.map(key => localStorage.getItem(key))', saved_keys)
    try:
        # Test assignment with already learned arts independently of the Tham Ngộ roll.
        page.evaluate("""([roots, skills, journey]) => {
          localStorage.setItem(journey, JSON.stringify({tier:'luyen-khi-5'}));
          localStorage.setItem(roots, JSON.stringify({awakened:true, rootIds:['hoa','thuy']}));
          localStorage.setItem(skills, JSON.stringify({
            learned:['liet-hoa-chuong','ngu-kiem-phi-hong','tang-phong-bo','luong-nghi-hoi-kiem',
                     'van-kiem-quy-tong','nhat-kiem-cach-the','kiem-dan-tinh-ha'],
            slots:[null,'liet-hoa-chuong','ngu-kiem-phi-hong'],
            sword:{mastery:{'ngu-kiem-phi-hong':60,'tang-phong-bo':15,'luong-nghi-hoi-kiem':15}}
          }));
        }""", saved_keys)
        page.reload()
        ready(page, 'khe-truc')
        expect(page.locator('[data-cast-slot="2"]')).to_have_count(0)
        expect(page.locator('[data-cast-slot="3"]')).to_have_accessible_name('Ô 3, Ngự Kiếm Phi Hồng')

        arts = ['van-kiem-quy-tong', 'nhat-kiem-cach-the', 'kiem-dan-tinh-ha']
        activate(shortcut)
        for slot, skill_id in enumerate(arts, 4):
            activate(panel.locator('[data-skills-page="book"]'))
            activate(panel.locator(f'[data-skill-entry="{skill_id}"]'))
            expect_skill_icon(panel.locator('[data-skills-seal]'), skill_id)
            assert panel.locator('[data-skills-name]').evaluate('e => e.scrollWidth <= e.clientWidth + 1')
            total = panel.locator('[data-skills-damage-total]')
            if skill_id == 'van-kiem-quy-tong':
                expect(total).to_be_visible()
                wave, final = panel.locator('[data-skill-stage-damage]').all_text_contents()
                expect(total.locator('td')).to_have_text(str(4 * int(wave) + int(final)))
            else:
                expect(total).to_be_hidden()
            expect(panel.locator('[data-skills-ultimate]')).to_be_visible()
            preview = panel.locator('[data-skills-empowered]')
            stages = panel.locator('[data-skill-stage-damage]')
            base = stages.all_text_contents()
            activate(preview)
            expect(preview).to_have_attribute('aria-pressed', 'true')
            assert int(stages.last.text_content()) > int(base[-1])
            activate(preview)
            expect(stages).to_have_text(base)
            expect(panel.locator('[data-skills-action="learn"]')).to_be_hidden()
            activate(panel.locator('[data-skills-action="assign"]'))
            activate(panel.locator(f'[data-skill-slot="{slot}"]'))
        activate(dialog.locator('.hud-dialog-close'))
        page.reload()
        ready(page, 'khe-truc', timeout=15000)
        for slot, skill_id in enumerate(arts, 4):
            expect_skill_icon(page.locator(f'[data-cast-slot="{slot}"] .hud-skill-art'), skill_id)
    finally:
        page.evaluate("""entries => entries.forEach(([key, value]) => {
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        })""", list(zip(saved_keys, previous)))
        page.reload()
        ready(page, 'khe-truc')


def cultivation_admin(page):
    shortcut = page.locator('#hud-shortcuts [data-hud-page="cultivation"]')
    feature = page.locator('#quiet-seat-dialog')
    admin = page.locator('#progression-debug-dialog')
    expect(page.locator('#progression-debug-button')).to_be_hidden()

    shortcut.click()
    opener = feature.get_by_role('button', name='Bảng admin', exact=True)
    expect(opener).to_be_visible()
    opener.click()
    expect(feature).to_be_hidden()
    expect(admin).to_be_visible()
    expect(admin.locator('[data-stat="power"]')).to_have_text('100')
    admin.locator('[data-debug-progress="99"]').click()
    admin.locator('#debug-apply').click()
    expect(admin).to_be_hidden()
    expect(page.locator('#cultivation-progress-value')).to_have_text('99%')

    shortcut.click()
    opener.click()
    expect(admin.locator('#debug-progress')).to_have_value('99')
    admin.get_by_role('button', name='Xem HUD', exact=True).click()
    expect(admin).to_be_hidden()
    page.keyboard.press('KeyJ')
    expect(page.locator('#combo-count')).to_have_text('1/3')


def expect_equipment_icon(icon, item_id):
    expect(icon).to_be_visible()
    expect(icon).to_have_attribute('src', re.compile(rf'/assets/ui/equipment/{re.escape(item_id)}\.png(?:\?v=[\w-]+)?$'))
    assert icon.evaluate('async image => { await image.decode(); return image.naturalWidth > 0; }'), item_id


def expect_equipment_frame(icon, grade):
    if grade is None:
        assert icon.get_attribute('data-grade') is None
    else:
        expect(icon).to_have_attribute('data-grade', grade)
    frame = icon.locator('..')
    expect(frame).to_be_visible()
    return frame.evaluate('element => getComputedStyle(element).borderTopColor')


def expect_equipment_shimmer(page, panel, minimum_frames):
    shimmer = panel.evaluate("""panel => {
      const animation = getComputedStyle(panel.closest('dialog'));
      const frames = [...panel.querySelectorAll('.equipment-icon-frame:has(> img[data-grade="cuc"])')]
        .filter(frame => frame.getClientRects().length)
        .map(frame => getComputedStyle(frame, '::before'));
      return {
        animation: animation.animationName,
        timing: animation.animationTimingFunction,
        iterations: animation.animationIterationCount,
        duration: animation.animationDuration,
        angles: frames.map(style => style.getPropertyValue('--equipment-shimmer-angle')),
        backgrounds: frames.map(style => style.backgroundImage)
      };
    }""")
    assert shimmer['animation'] == 'equipment-orange-shimmer'
    assert shimmer['timing'] == 'linear' and shimmer['iterations'] == 'infinite'
    assert float(shimmer['duration'].removesuffix('s')) > 0
    assert len(shimmer['angles']) >= minimum_frames
    assert len(set(shimmer['angles'])) == len(set(shimmer['backgrounds'])) == 1
    assert shimmer['angles'][0] and 'conic-gradient' in shimmer['backgrounds'][0]
    page.wait_for_function("""angle =>
      getComputedStyle(document.querySelector('#feature-dialog')).getPropertyValue('--equipment-shimmer-angle') !== angle
    """, arg=shimmer['angles'][0])
    return shimmer['duration']


def expect_world_sword(page, item_id, *, source='icon'):
    page.wait_for_function("""([id, source]) => {
      const sword = window.worldSword;
      return sword?.id === id
        && (source !== 'icon' || sword.source?.split("?")[0].endsWith(`/assets/ui/equipment/${id}.png`))
        && (source !== 'overlay' || sword.source === null);
    }""", arg=[item_id, source])


def expect_world_sword_aura(page, item_id, *, source='icon'):
    page.wait_for_function('([id, layer]) => window.worldSwordAuras?.get(id)?.has(layer)', arg=[item_id, source])
    assert page.evaluate('[...window.worldSwordAuras.keys()]') == [item_id]


def expect_equipment_doll(panel):
    doll = panel.locator('.equipment-doll')
    expect_equipment_icon(doll.locator('img[data-equipment-character-image]'), 'thanh-van-dung')
    assert doll.evaluate("""element => {
      const portrait = element.querySelector('[data-equipment-character-image]').getBoundingClientRect();
      const left = ['weapon', 'armor', 'bracers'];
      const right = ['boots', 'ring', 'pendant'];
      return [...left, ...right].every(slot => {
        const choice = element.querySelector(`[data-equipment-slot="${slot}"]`).getBoundingClientRect();
        return choice.width >= 44 && choice.height >= 44 && (left.includes(slot)
          ? choice.right <= portrait.left + 1 : choice.left >= portrait.right - 1);
      });
    }"""), 'Thanh Vân đứng giữa sáu ô bấm được'


def open_forge(page, touch=False):
    shortcut = page.locator('#hud-shortcuts [data-hud-page="craft"]')
    (shortcut.tap if touch else shortcut.click)()
    dialog = page.locator('#feature-dialog')
    panel = dialog.locator('[data-hud-panel="craft"]')
    expect(dialog.locator('#feature-heading')).to_have_text('Chế tạo')
    expect(panel).to_be_visible()
    return panel


def expect_forge_catalog(page, panel):
    dialog = page.locator('#feature-dialog')
    search = panel.get_by_role('searchbox', name='Tìm công thức', exact=True)
    recipes = panel.locator('[data-forge-select]')
    initial_count = recipes.count()
    assert initial_count > 1

    search.fill('kiem nguyet hoa')
    expect(recipes).to_have_count(1)
    expect(recipes).to_have_attribute('data-forge-select', 'hoang-nguyet-hoa-weapon')
    search.fill('cong thuc khong ton tai')
    expect(recipes).to_have_count(0)
    expect(panel.locator('[data-forge-empty]')).to_have_text('Chưa có công thức phù hợp với bộ lọc này.')
    search.clear()
    expect(recipes).to_have_count(initial_count)

    shortcut = page.locator('#hud-shortcuts [data-hud-page="craft"] .hud-shortcut-icon')
    for element, filename in [
        (panel.locator('.forge-hearth'), 'craft-workshop.webp'),
        (shortcut, 'craft-shortcut-v2.png'),
    ]:
        assert element.evaluate(r"""async (element, filename) => {
          const background = getComputedStyle(element).backgroundImage;
          const source = [...background.matchAll(/url\("([^"]+)"\)/g)]
            .find(([, url]) => new URL(url).pathname.endsWith('/' + filename))?.[1];
          if (!source) return false;
          const image = new Image();
          image.src = source;
          await image.decode();
          return image.naturalWidth > 0;
        }""", filename), f'Ảnh {filename} hiển thị trong giao diện Chế tạo'

    for element in (dialog, panel, panel.locator('.forge-workspace')):
        assert element.evaluate('element => element.scrollWidth <= element.clientWidth + 1')


def forge_material(panel, material_id):
    return panel.locator(f'[data-equipment-material="{material_id}"]')


def forge_equipment(panel, recipe_id, *, touch=False, quality_roll=0, refine=False):
    recipe = panel.locator(f'[data-forge-select="{recipe_id}"]')
    (recipe.tap if touch else recipe.click)()
    action = panel.locator(f'[data-equipment-recipe="{recipe_id}"]')
    expect(action).to_be_enabled()
    panel.evaluate("""(_, quality) => {
      const rolls = [0, quality];
      window.restoreForgeRandom = Math.random;
      Math.random = () => rolls.shift() ?? 0;
    }""", quality_roll)
    try:
        (action.tap if touch else action.click)()
        popup = panel.locator('#forge-attempt-dialog')
        expect(popup).to_be_visible()
        expect(popup.locator('[data-forge-scene]')).to_be_visible()
        feedback = popup.locator('[data-forge-feedback]')
        expect(feedback).to_be_visible()
        expect(feedback).to_contain_text('Đã tinh luyện' if refine else 'Đã chế tạo')
        expect(popup.locator('[data-forge-scene]')).to_be_hidden()
        collect = panel.locator('[data-forge-collect]')
        (collect.tap if touch else collect.click)()
        expect(popup).to_be_hidden()
    finally:
        panel.evaluate('() => { Math.random = window.restoreForgeRandom; delete window.restoreForgeRandom; }')
    expect(panel).to_be_visible()
    if refine:
        expect(action).to_be_disabled()


def forge_probability(page, url):
    page.goto(url + '?debug=1&forge=probability#khe-truc')
    ready(page, 'khe-truc')
    dialog = page.locator('#feature-dialog')
    admin = page.locator('#progression-debug-dialog')
    close = dialog.locator('.hud-dialog-close')
    recipe_id = 'hoang-nguyet-hoa-weapon'
    source_id = 'hoang-nguyet-hoa-thuong-weapon'
    refined_id = 'hoang-cuc-weapon'

    def select_weapon(mode='forge'):
        forge = open_forge(page)
        forge.locator(f'[data-forge-mode="{mode}"]').click()
        forge.locator(f'[data-forge-select="{recipe_id}"]').click()
        return forge

    def open_admin():
        page.locator('#progression-debug-button').click()
        expect(admin).to_be_visible()

    forge = open_forge(page)
    expect_forge_catalog(page, forge)
    forge.locator(f'[data-forge-select="{recipe_id}"]').click()
    chance = forge.locator('[data-forge-chance]')
    booster = forge.locator('[data-forge-booster]')
    booster_count = forge.locator('[data-forge-booster-count]')
    trial = forge.locator(f'[data-equipment-recipe="{recipe_id}"]')
    feedback = forge.locator('[data-forge-feedback]')
    for grade, percent in [('ha', '65%'), ('trung', '30%'), ('thuong', '5%')]:
        expect(forge.locator(f'[data-forge-outcome="{grade}"] [data-forge-outcome-chance]')).to_have_text(percent)
    expect(forge.locator('[data-forge-outcome="cuc"]')).to_have_count(0)
    expect(forge.locator('[data-forge-marks]')).to_have_count(0)
    expect(chance).to_have_text('40%')
    expect(booster).to_be_disabled()
    close.click()

    open_admin()
    admin.locator('#debug-grant-materials').click()
    admin.locator('#debug-forge-booster').select_option('nguyet-hoa-linh-lo')
    admin.locator('#debug-grant-forge-booster').click()
    admin.locator('#debug-forge-roll').select_option('failure')
    admin.locator('#debug-close').click()

    select_weapon()
    expect(chance).to_have_text('40%')
    expect(booster_count).to_have_text('1')
    booster.check()
    expect(chance).to_have_text('65%')
    expect(forge.locator('[data-forge-failure-costs]')).to_contain_text('Nguyệt Hoa Linh Lộ')
    expect(forge.locator('[data-forge-protected]')).to_contain_text('Tơ Nguyệt Ảnh')
    trial.click()
    expect(forge.locator('[data-forge-scene]')).to_be_visible()
    expect(trial).to_be_disabled()
    expect(feedback).to_be_visible()
    expect(feedback).to_have_attribute('data-result', 'failed')
    expect(chance).to_have_text('40%')
    expect(booster_count).to_have_text('0')
    expect(booster).to_be_disabled()
    for material_id, amount in [('fang', '27'), ('frost', '28'), ('moon', '30')]:
        expect(forge_material(forge, material_id)).to_have_text(amount)
    forge.locator('[data-forge-ack]').click()
    close.click()

    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    select_weapon()
    expect(chance).to_have_text('40%')
    forge_equipment(forge, recipe_id, quality_roll=.99)
    expect(forge_material(forge, 'moon')).to_have_text('29')
    upper_outcome = forge.locator('[data-forge-outcome="thuong"]')
    expect(upper_outcome.locator('[data-forge-outcome-chance]')).to_have_text('5%')
    close.click()

    page.locator('#hud-shortcuts [data-hud-page="equipment"]').click()
    equipment = dialog.locator('[data-hud-panel="equipment"]')
    source = equipment.locator(f'[data-equipment-item="{source_id}"]')
    expect(source).to_be_visible()
    expect(equipment.locator(f'[data-equipment-item="{refined_id}"]')).to_have_count(0)
    source.click()
    equipment.locator('[data-equipment-action="equip"]').click()
    power_before = page.locator('#hero-power').inner_text()
    close.click()

    select_weapon('refine')
    expect(chance).to_have_text('40%')
    expect(forge.locator('[data-forge-source]')).to_be_visible()
    expect(forge.locator('[data-forge-outcome="cuc"] [data-forge-outcome-chance]')).to_have_text('100%')
    expect(trial).to_be_disabled()
    close.click()

    open_admin()
    admin.locator('#debug-grant-refinement-material').click()
    admin.locator('#debug-forge-roll').select_option('failure')
    admin.locator('#debug-close').click()

    select_weapon('refine')
    expect(trial).to_be_enabled()
    trial.click()
    expect(feedback).to_be_visible()
    expect(feedback).to_have_attribute('data-result', 'failed')
    expect(chance).to_have_text('40%')
    expect(forge_material(forge, 'cuc-linh-tuy')).to_have_text('1')
    expect(forge_material(forge, 'frost')).to_have_text('23')
    expect(page.locator('#hero-power')).to_have_text(power_before)
    forge.locator('[data-forge-ack]').click()
    forge_equipment(forge, recipe_id, refine=True)
    expect(forge_material(forge, 'cuc-linh-tuy')).to_have_text('0')
    close.click()

    page.locator('#hud-shortcuts [data-hud-page="equipment"]').click()
    expect(source).to_have_count(0)
    expect(equipment.locator(f'[data-equipment-item="{refined_id}"]')).to_have_attribute('data-equipped', 'true')
    expect(page.locator('#hero-power')).not_to_have_text(power_before)
    close.click()


def enhancement_hud(page, url, touch=False):
    page.goto(url + '?debug=1&enhancement=1#khe-truc')
    ready(page, 'khe-truc')
    dialog = page.locator('#feature-dialog')
    admin = page.locator('#progression-debug-dialog')
    close = dialog.locator('.hud-dialog-close')
    panel = dialog.locator('[data-hud-panel="enhancement"]')
    equipment = dialog.locator('[data-hud-panel="equipment"]')
    weapon_id = 'hoang-cuc-weapon'
    armor_id = 'hoang-ha-armor'
    power = page.locator('#hero-power')
    notice = page.locator('#hud-power-notice')
    notice_value = page.locator('#hud-power-notice-value')
    notice_delta = page.locator('#hud-power-notice-delta')
    stage = panel.locator('[data-enhancement-stage]')
    weapon_tile = panel.locator(f'[data-enhancement-item="{weapon_id}"]')
    chance = panel.locator('[data-enhancement-chance]')
    frost_toggle = panel.locator('[data-enhancement-frost]')
    protection_toggle = panel.locator('[data-enhancement-protection]')
    wallet = dialog.locator('[data-enhancement-wallet]')
    stones = panel.locator('[data-enhancement-material="linh-thach"]')

    def activate(target):
        (target.tap if touch else target.click)()

    def open_enhancement():
        activate(page.locator('#hud-shortcuts [data-hud-page="enhancement"]'))
        expect(dialog.locator('#feature-heading')).to_have_text('Rèn đồ')
        expect(panel).to_be_visible()

    def open_admin():
        activate(page.locator('#progression-debug-button'))
        expect(admin).to_be_visible()

    def select_item(item_id):
        activate(panel.locator(f'[data-enhancement-item="{item_id}"]'))

    def failure_next():
        activate(close)
        open_admin()
        admin.locator('#debug-forge-roll').select_option('failure')
        activate(admin.locator('#debug-close'))
        open_enhancement()
        select_item(weapon_id)

    def attempt(result, after, *, effect, direction=None):
        before = power.inner_text().strip()
        page.evaluate('window.enhancementEffects.length = 0')
        activate(panel.locator('[data-enhancement-action]'))
        expect(panel.locator('[data-enhancement-feedback]')).to_have_attribute('data-result', result)
        expect(panel.locator('[data-enhancement-level]')).to_have_text(f'+{after}')
        page.wait_for_function('effect => window.enhancementEffects.includes(effect)', arg=effect)
        if direction is not None:
            current = power.inner_text().strip()
            difference = int(current.replace('.', '')) - int(before.replace('.', ''))
            measured_direction = 'up' if difference > 0 else 'down' if difference < 0 else 'same'
            assert measured_direction == direction
            expect(notice).to_be_visible()
            expect(notice).to_have_attribute('data-direction', direction)
            expect(notice).to_have_attribute('data-over-dialog', re.compile('.*'))
            assert notice.evaluate("""element => element.matches(':popover-open')
                                   && getComputedStyle(element).pointerEvents === 'none'""")
            sign = '+' if difference > 0 else '−'
            expect(notice_delta).to_have_text(f'{sign}{abs(difference)}' if difference else 'Giữ nguyên')
            expect(notice_value).to_have_text(current)

    def expect_level(band, level):
        badge = weapon_tile.locator('.enhancement-tile-level')
        expect(badge).to_have_attribute('data-enhancement-band', band)
        expect(badge).to_have_text(f'+{level}')
        assert badge.evaluate("element => getComputedStyle(element).backgroundColor === 'rgba(0, 0, 0, 0)'")
        return badge.evaluate('element => getComputedStyle(element).color')

    def expect_materials(frost, iron, protection):
        for material_id, amount in [('frost', frost), ('linh-thiet', iron), ('phu-ho-ren', protection)]:
            row = panel.locator(f'[data-enhancement-material="{material_id}"]')
            expect(row.locator('[data-enhancement-stock]')).to_have_text(str(amount))

    def expect_stones(balance, fee):
        expect(wallet).to_have_text(str(balance))
        expect(stones.locator('[data-enhancement-stock]')).to_have_text(str(balance))
        expect(stones.locator('[data-enhancement-cost]')).to_have_text(str(fee))

    assert page.get_by_role('button', name='Chế tạo', exact=True).count() == 1
    open_enhancement()
    expect(panel.locator('[data-enhancement-item]')).to_have_count(0)
    expect(panel.locator('[data-enhancement-focus]')).to_be_visible()
    expect(panel.locator('[data-enhancement-placeholder]')).to_be_visible()
    expect(panel.locator('[data-enhancement-action]')).to_be_disabled()
    expect(wallet).to_have_text('0')
    expect(panel.locator('.enhancement-sigil')).to_have_count(0)
    assert stage.evaluate(r"""async stage => {
      const source = [...getComputedStyle(stage).backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
        .map(match => match[1]).find(url => url.endsWith('/enhancement-reference-stage.webp'));
      if (!source) return false;
      const image = new Image();
      image.src = source;
      await image.decode();
      return image.naturalWidth > 0;
    }"""), 'Pháp trận dùng ảnh tĩnh đã tải'
    stage.evaluate("""element => {
      window.enhancementEffects = [];
      const readOutcome = value => {
        if (value) window.enhancementEffects.push(value);
      };
      new MutationObserver(entries => {
        for (const entry of entries) {
          readOutcome(entry.oldValue);
          readOutcome(entry.target.dataset.enhancementEffect);
        }
      }).observe(element, {subtree:true, attributes:true, attributeFilter:['data-enhancement-effect'], attributeOldValue:true});
    }""")
    activate(close)

    open_admin()
    for item_id in (weapon_id, armor_id):
        admin.locator('#debug-equipment').select_option(item_id)
        activate(admin.locator('#debug-grant-equipment'))
    activate(admin.locator('#debug-close'))

    open_enhancement()
    select_item(weapon_id)
    expect_stones(0, 10)
    expect(stones).to_have_attribute('data-enough', 'false')
    expect(panel.locator('[data-enhancement-action]')).to_be_disabled()
    activate(close)

    open_admin()
    activate(admin.locator('#debug-grant-enhancement-materials'))
    activate(admin.locator('#debug-close'))

    activate(page.locator('#hud-shortcuts [data-hud-page="equipment"]'))
    expect(wallet).to_be_hidden()
    activate(equipment.locator(f'[data-equipment-item="{weapon_id}"]'))
    activate(equipment.locator('[data-equipment-action="equip"]'))
    initial_power = power.inner_text().strip()
    activate(close)

    open_enhancement()
    expect(panel.locator('[data-enhancement-item]')).to_have_count(2)
    activate(panel.locator('[data-enhancement-filter="materials"]'))
    expect(panel.locator('[data-enhancement-item]')).to_have_count(0)
    expect(panel.get_by_role('img', name='Linh Thiết · 30')).to_be_visible()
    expect(panel.get_by_role('img', name='Phù Hộ Rèn · 5')).to_be_visible()
    activate(panel.locator('[data-enhancement-filter="armor"]'))
    expect(panel.locator('[data-enhancement-item]')).to_have_count(1)
    expect(panel.locator(f'[data-enhancement-item="{armor_id}"]')).to_be_visible()
    activate(panel.locator('[data-enhancement-filter="weapon"]'))
    select_item(weapon_id)
    expect(weapon_tile.get_by_text('Đang mặc', exact=True)).to_be_visible()
    plain_color = expect_level('plain', 0)
    expect_equipment_icon(panel.locator('[data-enhancement-image]'), weapon_id)
    expect(panel.locator('[data-enhancement-placeholder]')).to_be_hidden()
    expect(panel.locator('[data-enhancement-level]')).to_have_text('+0')
    expect(panel.locator('[data-enhancement-next-level]')).to_have_text('+1')
    expect(chance).to_have_text('100%')
    expect(frost_toggle).to_be_disabled()
    expect(protection_toggle).to_be_disabled()
    expect_stones(500, 10)
    expect(stones).to_have_attribute('data-enough', 'true')
    attack = panel.locator('[data-enhancement-stat="attack"]')
    expect(attack.locator('[data-enhancement-before]')).to_have_text('22')
    expect(attack.locator('[data-enhancement-after]')).to_have_text('25,08')
    expect(attack.locator('[data-enhancement-gain]')).to_have_text('+3,08')
    if not touch:
        assert panel.evaluate("""element => {
          const bounds = selector => element.querySelector(selector).getBoundingClientRect();
          const stage = bounds('.enhancement-stage');
          const bag = bounds('.enhancement-bag');
          const plan = bounds('.enhancement-plan');
          return bag.left >= stage.right - 1 && plan.top >= stage.bottom - 1;
        }"""), 'Túi đồ nằm bên phải pháp trận, bảng chỉ số nằm dưới'
    attempt('success', 1, effect='success', direction='up')
    low_color = expect_level('ha', 1)
    assert low_color != plain_color
    expect_materials(30, 29, 5)
    expect_stones(490, 16)
    expect(power).not_to_have_text(initial_power)
    power_plus_one = power.inner_text().strip()
    expect(chance).to_have_text('85,33%')
    expect(panel.locator('[data-enhancement-protection-count]')).to_have_text('5')

    failure_next()
    frost_toggle.check()
    expect(chance).to_have_text('88,33%')
    attempt('failure', 0, effect='drop', direction='down')
    assert expect_level('plain', 0) == plain_color
    expect_materials(29, 27, 5)
    expect_stones(474, 10)
    expect(power).to_have_text(initial_power)
    expect(panel.locator('[data-enhancement-protection-count]')).to_have_text('5')
    attempt('success', 1, effect='success', direction='up')
    expect_stones(464, 16)

    failure_next()
    protection_toggle.check()
    expect(panel.locator('[data-enhancement-base-chance]')).to_have_text('85,33%')
    expect(chance).to_have_text('90,33%')
    frost_toggle.check()
    expect(chance).to_have_text('93,33%')
    attempt('failure', 1, effect='protected', direction='same')
    expect_materials(28, 24, 4)
    expect_stones(448, 16)
    expect(chance).to_have_text('85,33%')
    expect(panel.locator('[data-enhancement-feedback]')).to_contain_text('Phù Hộ Rèn giữ')
    protection_toggle.check()
    frost_toggle.check()
    expect(chance).to_have_text('93,33%')
    expect(power).to_have_text(power_plus_one)
    expect(panel.locator('[data-enhancement-protection-count]')).to_have_text('4')
    assert dialog.evaluate('element => element.scrollWidth <= element.clientWidth + 1')
    activate(close)
    expect(stage.locator('[data-enhancement-effect]')).to_have_count(0)

    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    open_enhancement()
    select_item(weapon_id)
    expect(panel.locator('[data-enhancement-level]')).to_have_text('+1')
    expect_stones(448, 16)
    expect(chance).to_have_text('85,33%')
    expect(panel.locator('[data-enhancement-protection-count]')).to_have_text('4')
    activate(close)
    activate(page.locator('#hud-shortcuts [data-hud-page="equipment"]'))
    upgraded = equipment.locator(f'[data-equipment-item="{weapon_id}"]')
    expect(upgraded).to_have_attribute('data-equipped', 'true')
    expect(upgraded).to_contain_text('+1')
    activate(close)

    if not touch:
        open_enhancement()
        select_item(weapon_id)
        page.evaluate('window.restoreEnhancementRandom = Math.random; Math.random = () => 0')
        try:
            for level in (2, 3, 4):
                if level == 4:
                    expect(attack.locator('[data-enhancement-gain]')).to_have_text('+2,64')
                attempt('success', level, effect='success')
        finally:
            page.evaluate('Math.random = window.restoreEnhancementRandom; delete window.restoreEnhancementRandom')
        assert expect_level('trung', 4) != low_color

        expect(notice).to_be_hidden()
        select_item(armor_id)
        defense = panel.locator('[data-enhancement-stat="defense"]')
        expect(defense.locator('[data-enhancement-after]')).to_have_text('2,08')
        expect(defense.locator('[data-enhancement-gain]')).to_have_text('+0,08')
        raw_power = power.inner_text().strip()
        attempt('success', 1, effect='success')
        expect(power).to_have_text(raw_power)
        expect(notice).to_be_hidden()
        activate(close)


def equipment_hud(page, url):
    page.goto(url + '?debug=1#khe-truc')
    ready(page, 'khe-truc')
    dialog = page.locator('#feature-dialog')
    panel = dialog.locator('[data-hud-panel="equipment"]')
    close = dialog.locator('.hud-dialog-close')
    power = page.locator('#hero-power')
    live_power = panel.locator('[data-equipment-power]')
    delta = panel.locator('[data-equipment-power-change]')
    portrait = panel.locator('img[data-equipment-character-image]')
    held_sword = panel.locator('img[data-equipment-character-sword]')
    sword_grip = panel.locator('img[data-equipment-character-grip]')
    preview_icon = panel.locator('img[data-equipment-preview-image]')
    equip = panel.locator('[data-equipment-action="equip"]')
    unequip = panel.locator('[data-equipment-action="unequip"]')
    owned = panel.locator('[data-equipment-item]')
    equipped_sets = panel.locator('[data-equipment-active-sets]')
    tung_moc = equipped_sets.locator('[data-equipment-set="tung-moc"]')

    def open_equipment():
        page.locator('#hud-shortcuts [data-hud-page="equipment"]').click()
        expect(panel).to_be_visible()

    def expect_equipped_view(item_id):
        close.click()
        page.evaluate('window.worldSword = window.worldSwordAuras = null')
        expect_world_sword(page, item_id)
        expect_world_sword_aura(page, item_id)
        open_equipment()

    def item(item_id):
        return panel.locator(f'[data-equipment-item="{item_id}"]')

    def open_admin():
        page.locator('#hud-shortcuts [data-hud-page="cultivation"]').click()
        page.locator('#open-progression-admin').click()
        admin = page.locator('#progression-debug-dialog')
        expect(admin).to_be_visible()
        return admin

    def select_tier(tier_id):
        admin = open_admin()
        admin.locator('#debug-tier').select_option(tier_id)
        admin.locator('#debug-apply').click()
        expect(admin).to_be_hidden()

    def expect_preview(stat, before, after):
        row = panel.locator(f'[data-equipment-stat="{stat}"]')
        expect(row.locator('[data-equipment-before]')).to_have_text(before)
        expect(row.locator('[data-equipment-after]')).to_have_text(after)

    def equip_item(item_id):
        item(item_id).click()
        equip.click()
        expect(dialog).to_be_visible()
        expect(item(item_id)).to_have_attribute('data-equipped', 'true')

    def expect_power(score, change):
        expect(power).to_have_text(score)
        expect(live_power).to_have_text(score)
        expect(delta).to_have_text(change)

    open_equipment()
    expect(dialog.locator('#feature-heading')).to_have_text('Trang bị')
    expect(panel.locator('[data-equipment-slot]')).to_have_count(6)
    expect_equipment_doll(panel)
    expect(owned).to_have_count(0)
    expect(panel.locator('[data-equipment-empty]')).to_contain_text('Chế tạo')
    expect(held_sword).to_be_hidden()
    assert panel.locator('.equipment-inventory').evaluate("""inventory => {
      const character = inventory.closest('.equipment-panel').querySelector('.equipment-doll');
      return character.getBoundingClientRect().right <= inventory.getBoundingClientRect().left;
    }"""), 'Túi đồ nằm cạnh Thanh Vân trên desktop'
    expect(panel.locator('[data-equipment-tab="craft"]')).to_have_count(0)
    close.click()
    forge_shortcut = page.locator('#hud-shortcuts [data-hud-page="enhancement"] .hud-shortcut-icon')
    assert forge_shortcut.evaluate('icon => parseFloat(getComputedStyle(icon).backgroundSize) >= 170')
    forge = open_forge(page)
    for material_id in ['fang', 'hide', 'frost', 'thorn', 'scale', 'moon', 'cuc-linh-tuy']:
        expect(forge_material(forge, material_id)).to_have_text('0')
    expect(forge.locator('[data-equipment-recipe="hoang-tung-moc-weapon"]')).to_be_disabled()
    recipes = forge.locator('[data-forge-select]')
    expect(recipes).to_have_count(24)
    slot_filter = forge.locator('[data-forge-slot]')
    slot_filter.select_option('weapon')
    expect(recipes).to_have_count(4)
    forge.locator('[data-forge-set="nguyet-hoa"]').click()
    expect(recipes).to_have_count(1)
    slot_filter.select_option('all')
    expect(recipes).to_have_count(6)
    forge.locator('[data-forge-select="hoang-nguyet-hoa-weapon"]').click()
    expect(forge.locator('[data-equipment-recipe="hoang-nguyet-hoa-weapon"]')).to_be_disabled()
    expect(forge.locator('[data-forge-required]')).to_contain_text('Tơ Nguyệt Ảnh')
    forge.locator('[data-forge-mode="refine"]').click()
    forge.locator('[data-forge-select="hoang-nguyet-hoa-weapon"]').click()
    forge_shimmer_period = expect_equipment_shimmer(page, forge, minimum_frames=2)
    forge.locator('[data-forge-mode="forge"]').click()
    for rank_id, rank_label in [('huyen', 'Huyền'), ('dia', 'Địa'), ('thien', 'Thiên')]:
        rank = forge.locator(f'[data-forge-rank="{rank_id}"]')
        rank.click()
        expect(rank).to_have_attribute('aria-pressed', 'true')
        expect(recipes).to_have_count(0)
        expect(forge.locator('[data-forge-empty]')).to_have_text(f'Chưa có công thức {rank_label} cấp.')
        expect(forge.locator('[data-forge-detail]')).to_be_hidden()
    forge.locator('[data-forge-rank="hoang"]').click()
    expect(forge.locator('[data-forge-set="all"]')).to_have_attribute('aria-pressed', 'true')
    expect(recipes).to_have_count(24)
    ready_filter = forge.locator('[data-forge-ready]')
    ready_filter.click()
    expect(ready_filter).to_have_attribute('aria-pressed', 'true')
    expect(recipes).to_have_count(0)
    expect(forge.locator('[data-forge-empty]')).to_have_text('Chưa có món nào đủ nguyên liệu trong bộ lọc này.')
    ready_filter.click()
    close.click()

    admin = open_admin()
    admin.locator('#debug-grant-materials').click()
    admin.locator('#debug-grant-refinement-material').click()
    admin.locator('#debug-close').click()
    forge = open_forge(page)
    for material_id in ['fang', 'hide', 'frost', 'thorn', 'scale', 'moon']:
        expect(forge_material(forge, material_id)).to_have_text('30')
    for slot in ['weapon', 'armor', 'bracers', 'boots', 'ring', 'pendant']:
        forge_equipment(forge, f'hoang-tung-moc-{slot}')
    expect(forge_material(forge, 'fang')).to_have_text('27')
    ready_filter.click()
    expect(recipes).to_have_count(24)
    expect(forge.locator('[data-forge-select="hoang-tung-moc-weapon"]')).to_be_visible()
    ready_filter.click()
    close.click()
    open_equipment()
    expect(owned).to_have_count(6)
    expect(item('hoang-trung-weapon')).to_have_count(0)

    item('hoang-ha-weapon').click()
    expect_preview('attack', '10', '12')
    expect_preview('power', '100', '111')
    expect(power).to_have_text('100')
    expect(held_sword).to_be_hidden()
    expect_equipment_icon(portrait, 'thanh-van-dung')
    expect(sword_grip).to_be_hidden()
    equip_item('hoang-ha-weapon')
    expect_equipment_icon(held_sword, 'hoang-ha-weapon')
    expect_equipment_icon(portrait, 'thanh-van-nam-kiem')
    expect_equipment_icon(sword_grip, 'thanh-van-nam-kiem')
    expect_power('111', '+11')
    expect_equipped_view('hoang-ha-weapon')

    item('hoang-ha-armor').click()
    expect_preview('maxHp', '100', '114')
    expect_preview('power', '111', '118')
    equip_item('hoang-ha-armor')
    expect_power('118', '+7')
    expect(tung_moc.locator('[data-equipment-set-count]')).to_have_text('Đang mặc 2/6')
    expect(tung_moc.locator('[data-equipment-set-bonus="2"]')).to_have_attribute('data-active', 'true')

    unequip.click()
    expect(dialog).to_be_visible()
    expect_power('111', '−7')
    expect(item('hoang-ha-armor')).to_have_attribute('data-equipped', 'false')
    expect(tung_moc.locator('[data-equipment-set-count]')).to_have_text('Đang mặc 1/6')
    expect(tung_moc.locator('[data-equipment-set-bonus="2"]')).to_have_attribute('data-active', 'false')
    for slot in ['armor', 'bracers', 'boots', 'ring', 'pendant']:
        equip_item(f'hoang-ha-{slot}')
    expect(live_power).to_have_text('138')
    expect(tung_moc.locator('[data-equipment-set-count]')).to_have_text('Đang mặc 6/6')
    for threshold in [2, 4, 6]:
        expect(tung_moc.locator(f'[data-equipment-set-bonus="{threshold}"]')).to_have_attribute('data-active', 'true')
    close.click()

    forge = open_forge(page)
    for set_id, exclusive, roll in [('thanh-phong', 'thorn', .7), ('han-suong', 'scale', .99), ('nguyet-hoa', 'moon', .99)]:
        forge.locator(f'[data-forge-set="{set_id}"]').click()
        forge_equipment(forge, f'hoang-{set_id}-weapon', quality_roll=roll)
        expect(forge_material(forge, exclusive)).to_have_text('29')
    forge.locator('[data-forge-mode="refine"]').click()
    forge_equipment(forge, 'hoang-nguyet-hoa-weapon', refine=True)
    expect(page.locator('#hero-realm')).to_contain_text('tầng 1')
    close.click()
    open_equipment()
    panel.locator('[data-equipment-slot="weapon"]').click()
    expect(owned).to_have_count(4)
    weapon_icon = panel.locator('[data-equipment-slot="weapon"] img[data-equipment-slot-image]')
    grade_colors = {
        'ha': 'rgb(90, 171, 114)', 'trung': 'rgb(94, 158, 213)',
        'thuong': 'rgb(177, 132, 223)', 'cuc': 'rgb(233, 139, 55)',
    }
    current_grade = 'ha'
    for grade, color in grade_colors.items():
        item_id = f'hoang-{grade}-weapon'
        choice = item(item_id)
        icon = choice.locator('img[data-equipment-item-image]')
        expect_equipment_icon(icon, item_id)
        assert expect_equipment_frame(icon, grade) == color
        choice.click()
        expect_equipment_icon(preview_icon, item_id)
        assert expect_equipment_frame(preview_icon, grade) == color
        expect_equipment_icon(held_sword, f'hoang-{current_grade}-weapon')
        if grade == 'trung':
            expect_equipped_view(f'hoang-{current_grade}-weapon')
        if grade != current_grade:
            equip_item(item_id)
            expect_equipment_icon(held_sword, item_id)
            assert expect_equipment_frame(weapon_icon, grade) == color
            expect_equipped_view(item_id)
            current_grade = grade

    assert expect_equipment_shimmer(page, panel, minimum_frames=3) == forge_shimmer_period
    page.emulate_media(reduced_motion='reduce')
    try:
        assert dialog.evaluate('dialog => getComputedStyle(dialog).animationName') == 'none'
        assert expect_equipment_frame(weapon_icon, 'cuc') == grade_colors['cuc']
    finally:
        page.emulate_media(reduced_motion='no-preference')
    expect(page.locator('#hero-realm')).to_contain_text('tầng 1')
    expect(tung_moc.locator('[data-equipment-set-bonus="4"]')).to_have_attribute('data-active', 'true')
    starting_power = live_power.text_content()
    close.click()
    page.evaluate('window.worldSword = null')
    expect_world_sword(page, 'hoang-cuc-weapon')
    page.evaluate('window.worldSwordAuras = null')
    page.keyboard.press('KeyJ')
    expect_world_sword(page, 'hoang-cuc-weapon', source='overlay')
    expect_world_sword_aura(page, 'hoang-cuc-weapon', source='overlay')
    expect_world_sword(page, 'hoang-cuc-weapon')
    page.evaluate('window.worldSwordAuras = null')
    page.keyboard.down('KeyW')
    page.keyboard.down('KeyD')
    try:
        expect_world_sword(page, 'hoang-cuc-weapon', source='overlay')
        expect_world_sword_aura(page, 'hoang-cuc-weapon', source='overlay')
    finally:
        page.keyboard.up('KeyW')
        page.keyboard.up('KeyD')

    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    page.evaluate('window.worldSword = window.worldSwordAuras = null')
    expect_world_sword(page, 'hoang-cuc-weapon')
    expect_world_sword_aura(page, 'hoang-cuc-weapon')
    open_equipment()
    expect_equipment_icon(held_sword, 'hoang-cuc-weapon')
    close.click()
    select_tier('luyen-khi-vien-man')
    select_tier('luyen-khi-1')
    open_equipment()
    panel.locator('[data-equipment-slot="weapon"]').click()
    expect(item('hoang-cuc-weapon')).to_have_attribute('data-equipped', 'true')
    expect_equipment_icon(held_sword, 'hoang-cuc-weapon')
    expect_equipment_icon(weapon_icon, 'hoang-cuc-weapon')
    expect(tung_moc.locator('[data-equipment-set-bonus="4"]')).to_have_attribute('data-active', 'true')
    expect(live_power).to_have_text(starting_power)
    equip_item('hoang-ha-weapon')
    expect_equipment_icon(held_sword, 'hoang-ha-weapon')
    unequip.click()
    expect(dialog).to_be_visible()
    expect(held_sword).to_be_hidden()
    expect_equipment_icon(portrait, 'thanh-van-dung')
    expect(sword_grip).to_be_hidden()
    close.click()
    page.evaluate('window.worldSword = window.worldSwordAuras = null')
    page.keyboard.press('KeyJ')
    expect_world_sword(page, 'wood', source=None)
    assert page.evaluate('window.worldSwordAuras?.size ?? 0') == 0

    admin = open_admin()
    admin.locator('#debug-equipment').select_option('hoang-trung-armor')
    admin.locator('#debug-grant-equipment').click()
    expect(admin.locator('#debug-feedback')).to_have_text('Đã thêm 1 món thử nghiệm vào túi.')
    admin.locator('#debug-grant-equipment').click()
    expect(admin.locator('#debug-feedback')).to_have_text('Các món đã có trong túi.')
    admin.locator('#debug-grant-equipment-set').click()
    expect(admin.locator('#debug-feedback')).to_have_text('Đã thêm 4 món thử nghiệm vào túi.')
    admin.locator('#debug-grant-equipment-set').click()
    expect(admin.locator('#debug-feedback')).to_have_text('Các món đã có trong túi.')
    admin.locator('#debug-close').click()
    open_equipment()
    panel.locator('[data-equipment-slot-all]').click()
    expect(owned).to_have_count(14)
    expect(item('hoang-trung-armor')).to_have_attribute('data-equipped', 'false')
    equip_item('hoang-trung-armor')
    close.click()

    admin = open_admin()
    upper_armor = 'hoang-tung-moc-thuong-armor'
    upper_boots = 'hoang-tung-moc-thuong-boots'
    refined_weapon = 'hoang-tung-moc-cuc-weapon'
    for item_id in [upper_armor, upper_boots, refined_weapon]:
        admin.locator('#debug-equipment').select_option(item_id)
        admin.locator('#debug-grant-equipment').click()
    admin.locator('#debug-close').click()
    open_equipment()
    equip_item(upper_armor)
    pair_bonus = tung_moc.locator('[data-equipment-set-bonus="2"]')
    quad_bonus = tung_moc.locator('[data-equipment-set-bonus="4"]')
    expect(pair_bonus.locator('[data-equipment-set-grade]')).to_contain_text('Hạ phẩm')
    item(upper_boots).click()
    expect(pair_bonus.locator('[data-equipment-set-after-grade]')).to_contain_text('Thượng phẩm')
    equip_item(upper_boots)
    expect(pair_bonus.locator('[data-equipment-set-grade]')).to_contain_text('Thượng phẩm')
    expect(quad_bonus.locator('[data-equipment-set-grade]')).to_contain_text('Hạ phẩm')
    equip_item(refined_weapon)
    expect_equipment_icon(held_sword, 'hoang-ha-weapon')
    assert expect_equipment_frame(weapon_icon, 'cuc') == grade_colors['cuc']
    expect_equipped_view('hoang-ha-weapon')
    close.click()


def progression_hud(page, url):
    page.goto('about:blank')
    page.goto(url + '?debug=1#khe-truc')
    ready(page, 'khe-truc')
    opener = page.locator('#progression-debug-button')
    dialog = page.locator('#progression-debug-dialog')
    realm = page.locator('#hero-realm')
    progress = page.locator('#cultivation-progress-value')
    medallion = page.locator('#hud-cultivation')
    power = page.locator('#hero-power')
    notice = page.locator('#hud-power-notice')
    value = page.locator('#hud-power-notice-value')
    delta = page.locator('#hud-power-notice-delta')

    def open_panel():
        opener.click()
        expect(dialog).to_be_visible()

    def apply_progress(percent, tier=None):
        open_panel()
        if tier is not None:
            dialog.locator('#debug-tier').select_option(label=tier)
        dialog.locator('#debug-progress').fill(str(percent))
        dialog.locator('#debug-apply').click()
        expect(dialog).to_be_hidden()

    def format_number(number):
        return f'{number:,}'.replace(',', '.')

    def expect_power_change(previous, current):
        expect(power).to_have_text(format_number(current))
        direction = 'up' if current > previous else 'down'
        expect(notice).to_be_visible()
        expect(notice).to_have_attribute('data-direction', direction)
        sign = '+' if direction == 'up' else '−'
        expect(delta).to_have_text(sign + format_number(abs(current - previous)))
        expect(value).to_have_text(format_number(current))
        box = notice.bounding_box()
        assert box['y'] + box['height'] < medallion.bounding_box()['y']

    expect(power).to_have_text('100')
    expect(opener).to_be_visible()
    expect(notice).to_be_hidden()
    apply_progress(99)
    expect(progress).to_have_text('99%')
    expect(medallion).to_have_attribute('data-state', 'overflow')
    expect(notice).to_be_hidden()

    apply_progress(100)
    open_panel()
    dialog.locator('#debug-advance').click()
    expect(dialog).to_be_hidden()
    expect(realm).to_have_text('Luyện Khí Sơ kỳ · tầng 2')
    expect_power_change(100, 110)
    expect(page.locator('#hero-health-value')).to_have_text('100 / 110')
    expect(progress).to_have_text('0%')

    for previous_tier, current_tier, previous_power, current_power, attack in [
        ('Luyện Khí Sơ kỳ · tầng 3', 'Luyện Khí Trung kỳ · tầng 4', 121, 224, 23),
        ('Luyện Khí Trung kỳ · tầng 6', 'Luyện Khí Hậu kỳ · tầng 7', 278, 514, 51),
        ('Luyện Khí Hậu kỳ · tầng 10', 'Luyện Khí Viên Mãn', 722, 1383, 124),
    ]:
        apply_progress(100, previous_tier)
        expect(realm).to_have_text(previous_tier)
        expect(power).to_have_text(format_number(previous_power))
        open_panel()
        dialog.locator('#debug-advance').click()
        expect(dialog).to_be_hidden()
        expect(realm).to_have_text(current_tier)
        expect_power_change(previous_power, current_power)
        expect(progress).to_have_text('0%')
        open_panel()
        expect(dialog.get_by_text('Tấn công', exact=True)).to_be_visible()
        expect(dialog.locator('[data-stat="attack"]')).to_have_text(format_number(attack))
        expect(dialog.locator('[data-stat="power"]')).to_have_text(format_number(current_power))
        dialog.locator('#debug-close').click()

    apply_progress(100)
    expect(medallion).to_have_attribute('data-state', 'overflow')
    expect(notice).to_be_hidden()

    open_panel()
    pills = dialog.locator('#debug-pill-count')
    expect(pills).to_have_text('0')
    dialog.locator('#debug-grant-pill').click()
    expect(pills).to_have_text('1')
    dialog.locator('#debug-fail').click()
    expect(dialog.locator('#debug-feedback')).to_contain_text('thất bại')
    expect(pills).to_have_text('0')
    expect(realm).to_have_text('Luyện Khí Viên Mãn')
    expect(power).to_have_text('1.383')
    expect(progress).to_have_text('100%')
    expect(notice).to_be_hidden()

    dialog.locator('#debug-grant-pill').click()
    value.evaluate("""element => {
      const readScore = () => Number(element.textContent.replaceAll('.', ''));
      window.powerSteps = [readScore()];
      new MutationObserver(() => window.powerSteps.push(readScore()))
        .observe(element, {childList:true, subtree:true, characterData:true});
    }""")
    dialog.locator('#debug-advance').click()
    expect(dialog).to_be_hidden()
    expect(realm).to_have_text('Trúc Cơ tầng 1')
    expect(medallion).to_have_attribute('data-state', 'breakthrough')
    expect_power_change(1383, 2774)
    animation_steps = page.evaluate('window.powerSteps')
    assert animation_steps[0] == 1383 and animation_steps[-1] == 2774
    assert any(1383 < score < 2774 for score in animation_steps), animation_steps
    expect(page.locator('#hero-health-value')).to_have_text('100 / 2.250')
    expect(progress).to_have_text('0%')
    expect(notice).to_be_hidden()
    open_panel()
    expect(pills).to_have_text('0')
    dialog.locator('#debug-refill').click()
    expect(page.locator('#hero-health-value')).to_have_text('2.250 / 2.250')
    dialog.locator('#debug-close').click()

    page.locator('#hud-shortcuts [data-hud-page="character"]').click()
    character = page.locator('#feature-dialog [data-hud-panel="character"]')
    expect(character.locator('[data-value="attack"]')).to_have_text('235')
    expect(character.locator('[data-value="defense"]')).to_have_text('40')
    expect(character.locator('[data-value="damageReduction"]')).to_have_text(re.compile(r'Giảm\s+50\s*%'))
    expect(character.locator('[data-value="power"]')).to_have_text('2.774')
    expect(character.locator('[data-value="comboDamage"]')).to_have_text('1.739')
    page.locator('#feature-dialog .hud-dialog-close').click()

    choose_map(page, 'rung-tuyet')
    ready(page, 'rung-tuyet')
    expect(realm).to_have_text('Trúc Cơ tầng 1')
    expect(power).to_have_text('2.774')
    expect(page.locator('#hero-health-value')).to_have_text('2.250 / 2.250')
    expect(notice).to_be_hidden()

    apply_progress(0, 'Luyện Khí Sơ kỳ · tầng 1')
    expect_power_change(2774, 100)
    expect(page.locator('#hero-health-value')).to_have_text('100 / 100')


def touch_progression_hud(page, url):
    page.emulate_media(reduced_motion='reduce')
    page.goto('about:blank')
    page.goto(url + '?debug=1#khe-truc')
    ready(page, 'khe-truc')
    opener = page.locator('#progression-debug-button')
    opener.tap()
    dialog = page.locator('#progression-debug-dialog')
    expect(dialog).to_be_visible()
    dialog.locator('#debug-tier').select_option(label='Luyện Khí Trung kỳ · tầng 4')
    dialog.locator('#debug-apply').tap()
    expect(dialog).to_be_hidden()
    expect(page.locator('#hero-realm')).to_have_text('Luyện Khí 4')
    expect(page.locator('#hero-power')).to_have_text('224')
    expect(page.locator('#hud-power-notice-value')).to_have_text('224')
    expect(page.locator('#hud-power-notice-delta')).to_have_text('+124')

    def expect_player_text_fits(selector):
        assert page.locator(selector).evaluate("""element => {
          const panel = element.closest('#player-panel').getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(element);
          return Array.from(range.getClientRects()).every(rect =>
            rect.left >= panel.left && rect.right <= panel.right &&
            rect.top >= panel.top && rect.bottom <= panel.bottom);
        }"""), selector

    expect_player_text_fits('#hero-realm')
    opener.tap()
    dialog.locator('#debug-tier').select_option(label='Trúc Cơ tầng 1')
    dialog.locator('#debug-apply').tap()
    expect(dialog).to_be_hidden()
    expect(page.locator('#hero-power')).to_have_text('2.774')
    expect(page.locator('#hero-health-value')).to_have_text('100 / 2.250')
    expect_player_text_fits('#hero-power')
    expect_player_text_fits('#hero-health-value')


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
    expect(page.locator('#target-button')).to_be_visible()
    page.keyboard.press('KeyQ')
    expect(page.locator('#encounter')).to_be_hidden()
    expect(page.locator('#target-button')).to_have_attribute('aria-pressed', 'false')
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
    expect(page.locator('#target-health-value')).to_have_text('78 / 78')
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
    page.wait_for_function("document.querySelector('#target-health').value < 78")
    wolf_hp = page.locator('#target-health').evaluate('(meter) => meter.value')
    expect(page.locator('#target-health-value')).to_have_text(f'{wolf_hp} / 78')
    page.wait_for_function("document.querySelector('#hero-health').value < 100")
    hero_hp = page.locator('#hero-health').evaluate('(meter) => meter.value')
    expect(page.locator('#hero-health-value')).to_have_text(f'{hero_hp} / 100')
    expect(page.locator('#hero-power')).to_have_text('100')

    dialog = page.locator('#feature-dialog')
    page.locator('#hud-shortcuts [data-hud-page="cultivation"]').click()
    page.locator('#open-progression-admin').click()
    admin = page.locator('#progression-debug-dialog')
    admin.locator('#debug-tier').select_option('luyen-khi-7')
    admin.locator('#debug-apply').click()
    expect(admin).to_be_hidden()
    expect(page.locator('#hero-realm')).to_have_text('Luyện Khí Hậu kỳ · tầng 7')
    for _ in range(8):
        if page.locator('#retry-encounter').is_visible():
            break
        page.keyboard.press('KeyJ')
        page.wait_for_function("!document.querySelector('#combo-count').hidden || !document.querySelector('#retry-encounter').hidden")
        page.wait_for_function("document.querySelector('#combo-count').hidden || !document.querySelector('#retry-encounter').hidden")
    expect(page.locator('#encounter-status')).to_contain_text('Đã hạ Tuyết Lang')
    page.locator('#hud-shortcuts [data-hud-page="equipment"]').click()
    inventory = dialog.locator('[data-hud-panel="equipment"]')
    expect(inventory.locator('[data-equipment-item]')).to_have_count(0)
    dialog.locator('.hud-dialog-close').click()
    forge = open_forge(page)
    for material_id, amount in [('fang', '2'), ('hide', '2'), ('frost', '1')]:
        expect(forge_material(forge, material_id)).to_have_text(amount)
    forge_equipment(forge, 'hoang-tung-moc-weapon')
    expect(forge_material(forge, 'fang')).to_have_text('0')
    dialog.locator('.hud-dialog-close').click()
    page.locator('#hud-shortcuts [data-hud-page="equipment"]').click()
    expect(inventory.locator('[data-equipment-item]')).to_have_count(1)
    expect(inventory.locator('[data-equipment-item="hoang-ha-weapon"]')).to_be_visible()
    dialog.locator('.hud-dialog-close').click()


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
      const {snowClearings} = await import(new URL('src/maps/snow-camp-layout.js', url));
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
        [1275,650],[415,790],[145,295],[1570,935],...snowClearings.map(({x,y})=>[x,y])];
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
        'size': [2600, 1940], 'unreachable': [], 'north': True, 'south': True,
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
    for id, title in [('rung-tuyet', 'Đài Truyền Tống'), ('khe-truc', 'Võ Quán Khê Trúc')]:
        page.evaluate('blocked => { window.blockMapHashchange = blocked; }', id == 'khe-truc')
        choose_map(page, id)
        ready(page, id)
        page.evaluate('window.blockMapHashchange = false')
        expect(page.locator('#combat-status')).to_have_text(title)
        expect(page.locator('#hero-power')).to_have_text('100')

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
        expect(page.locator('#hero-power')).to_have_text('100')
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


def mobile_landscape_joystick(page):
    joystick = page.locator('#mobile-joystick')
    knob = joystick.locator('.joystick-knob')
    expect(joystick).to_be_visible()
    bounds = joystick.bounding_box()
    x = bounds['x'] + bounds['width'] / 2
    y = bounds['y'] + bounds['height'] / 2
    attack = page.locator('#mobile-primary-skill').bounding_box()
    attack_point = {'x': attack['x'] + attack['width'] / 2, 'y': attack['y'] + attack['height'] / 2, 'id': 2}
    diagonal = {'x': x + bounds['width'] * .28, 'y': y + bounds['height'] * .28, 'id': 1}
    cdp = page.context.new_cdp_session(page)

    def dispatch(event, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': list(points)})

    initial_knob = knob.bounding_box()
    initial_hero = page.evaluate('courtyardHero')
    dispatch('touchStart', {'x': x, 'y': y, 'id': 1})
    try:
        expect(page.locator('#mobile-joystick[data-active]')).to_be_visible()
        dispatch('touchMove', {'x': x + bounds['width'] * .36, 'y': y, 'id': 1})
        page.wait_for_function('x => courtyardHero.x > x + 1', arg=initial_hero['x'])
        assert knob.bounding_box()['x'] > initial_knob['x']
        before_diagonal = page.evaluate('courtyardHero')
        dispatch('touchMove', diagonal)
        page.wait_for_function('p => courtyardHero.x > p.x + 1 && courtyardHero.y > p.y + 1', arg=before_diagonal)
        assert knob.bounding_box()['y'] > initial_knob['y']

        dispatch('touchStart', diagonal, attack_point)
        expect(page.locator('#combat-status')).to_contain_text('Hoành Trảm')
        expect(page.locator('#mobile-joystick[data-active]')).to_be_visible()
    finally:
        dispatch('touchEnd')
        cdp.detach()

    expect(page.locator('#mobile-joystick[data-active]')).to_have_count(0)
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    end_knob = knob.bounding_box()
    assert abs(end_knob['x'] - initial_knob['x']) < 1 and abs(end_knob['y'] - initial_knob['y']) < 1
    stopped = page.evaluate('({frame: heroDraws, point: courtyardHero})')
    page.wait_for_function('frame => heroDraws >= frame + 5', arg=stopped['frame'])
    position = page.evaluate('courtyardHero')
    assert hypot(position['x'] - stopped['point']['x'], position['y'] - stopped['point']['y']) < .5, (stopped, position)


def mobile_landscape_fullscreen(page):
    button = page.locator('#mobile-fullscreen-button')
    expect(button).to_be_visible()
    if page.evaluate('document.fullscreenEnabled'):
        button.tap()
        page.wait_for_function('document.fullscreenElement === document.documentElement')
        expect(button).to_be_hidden()
        page.evaluate('document.exitFullscreen()')
        expect(button).to_be_visible()

    page.evaluate("""() => {
      document.documentElement.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable'));
    }""")
    try:
        button.tap()
        dialog = page.locator('#mobile-fullscreen-dialog')
        expect(dialog).to_be_visible()
        dialog.locator('.hud-dialog-close').tap()
        expect(dialog).to_be_hidden()
    finally:
        page.evaluate('delete document.documentElement.requestFullscreen')


def mobile_landscape_hud(browser, url):
    wide = {'width': 844, 'height': 390}
    viewports = (wide, {'width': 667, 'height': 375}, {'width': 568, 'height': 320}, {'width': 568, 'height': 302}, {'width': 568, 'height': 280})
    touch_page = browser.new_page(viewport=wide, has_touch=True, is_mobile=True, reduced_motion='reduce')
    try:
        touch_page.add_init_script(f'({OBSERVE_CANVAS})()')
        touch_page.goto(url + '#tong-mon')
        ready(touch_page, 'tong-mon', timeout=20000)
        quest = touch_page.locator('#journey-objective')
        hotbar = touch_page.locator('.hud-hotbar')
        slots = hotbar.locator('.hud-slot:visible')
        primary = touch_page.locator('#mobile-primary-skill')
        cultivation = touch_page.locator('#open-cultivation-hud')
        toggle = touch_page.locator('#mobile-feature-toggle')
        shortcuts = touch_page.locator('#hud-shortcuts')
        joystick = touch_page.locator('#mobile-joystick')
        fullscreen = touch_page.locator('#mobile-fullscreen-button')
        right_arrow = touch_page.locator('[data-key="ArrowRight"]')

        def onscreen(locator):
            expect(locator).to_be_visible()
            box = locator.bounding_box()
            size = touch_page.viewport_size
            assert 0 <= box['x'] and box['x'] + box['width'] <= size['width'], box
            assert 0 <= box['y'] and box['y'] + box['height'] <= size['height'], box
            return box

        def disjoint(first, second):
            return any(
                a[axis] + a[size] <= b[axis]
                for a, b in ((first, second), (second, first))
                for axis, size in (('x', 'width'), ('y', 'height'))
            )

        def center(box):
            return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2

        for viewport in viewports:
            touch_page.set_viewport_size(viewport)
            quest_box = onscreen(quest)
            onscreen(toggle)
            onscreen(fullscreen)
            onscreen(joystick)
            expect(right_arrow).to_be_hidden()
            expect(shortcuts).to_be_hidden()
            expect(slots).to_have_count(7)
            expect(hotbar.locator('[data-hotbar-slot="1"]')).to_be_hidden()
            pad_box = onscreen(touch_page.locator('.pad'))
            cultivation_box = onscreen(cultivation)
            primary_box = onscreen(primary)
            slot_boxes = [onscreen(slot) for slot in slots.all()]
            control_boxes = slot_boxes + [onscreen(button) for button in touch_page.locator('.hud-actions > button:visible').all()]
            assert all(center(box)[0] >= viewport['width'] / 2 for box in [primary_box, *slot_boxes]), (viewport, slot_boxes)
            assert pad_box['x'] + pad_box['width'] <= cultivation_box['x'] < viewport['width'] / 2, cultivation_box
            assert min(cultivation_box['width'], cultivation_box['height']) >= 40, cultivation_box
            assert slots.evaluate_all('slots => slots.every(slot => getComputedStyle(slot).borderRadius === "50%")')
            assert all(36 <= box['width'] < primary_box['width'] and abs(box['width'] - box['height']) < 1 for box in slot_boxes)

            strike_x, strike_y = center(primary_box)
            offsets = [(strike_x - x, strike_y - y) for x, y in map(center, slot_boxes)]
            angles = [atan2(y, x) for x, y in offsets]
            assert max(angles) - min(angles) >= pi / 4, (viewport, offsets)
            assert len({round(y / 4) for _, y in offsets}) >= 4, (viewport, offsets)
            assert max(hypot(x, y) for x, y in offsets) <= 3 * primary_box['width'], (viewport, offsets)

            obstacles = [quest_box, pad_box, cultivation_box]
            for first, second in combinations(obstacles, 2):
                assert disjoint(first, second), (viewport, first, second)
            for control in control_boxes:
                assert all(disjoint(control, obstacle) for obstacle in obstacles), (viewport, control, obstacles)
            # Adjacent circles may share a rectangle corner without touching.
            for first, second in combinations(control_boxes, 2):
                x1, y1 = center(first)
                x2, y2 = center(second)
                assert hypot(x1 - x2, y1 - y2) >= (first['width'] + second['width']) / 2 - .5, (viewport, first, second)

        quest.tap(timeout=5000)
        expect(touch_page.locator('#journey-route-status')).to_have_text(
            re.compile(r'^(Đang (tìm|dẫn) đường|Đã đến)'))

        touch_page.set_viewport_size(wide)
        touch_page.evaluate("""() => {
          const learned = ['ngu-kiem-phi-hong','kiem-vuc','thien-kiem-tram','kiem-khi-ho-the',
            'linh-kiem-ho-than','tang-phong-bo','luong-nghi-hoi-kiem'];
          localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
          localStorage.setItem('luyen-kiem:skills:v1:thanh-van', JSON.stringify({learned, slots:[null,...learned]}));
        }""")
        touch_page.goto(url + 'index.html#khe-truc')
        ready(touch_page, 'khe-truc', timeout=20000)
        skill_buttons = slots.locator('button')
        expect(skill_buttons).to_have_count(7)
        for viewport in (wide, viewports[-1]):
            touch_page.set_viewport_size(viewport)
            assert skill_buttons.evaluate_all("""buttons => buttons.every(button => {
              const {x: left, y: top, width, height} = button.getBoundingClientRect();
              const x = left + width / 2, y = top + height / 2;
              return [[0,0], [.35,0], [-.35,0], [0,.35], [0,-.35]].every(([dx,dy]) =>
                button.contains(document.elementFromPoint(x + dx * width, y + dy * height)));
            })"""), viewport
        touch_page.set_viewport_size(wide)
        primary.tap()
        expect(touch_page.locator('#combat-status')).to_contain_text('Hoành Trảm')
        expect(touch_page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
        secondary = hotbar.locator('[data-cast-slot="2"]')
        secondary.tap()
        expect(secondary.locator('.hud-skill-timer')).to_be_visible()

        feature = touch_page.locator('#feature-dialog[open]')
        cultivation.tap()
        seat = touch_page.locator('#quiet-seat-dialog')
        expect(seat).to_be_visible()
        seat.locator('.hud-dialog-close').tap()

        toggle.tap()
        expect(toggle).to_have_attribute('aria-expanded', 'true')
        feature_buttons = shortcuts.locator('[data-hud-page]:visible')
        expect(feature_buttons).to_have_count(9)
        row_box = onscreen(shortcuts)
        map_box = onscreen(touch_page.locator('#minimap-button'))
        assert row_box['x'] + row_box['width'] <= map_box['x'], (row_box, map_box)
        assert row_box['y'] < map_box['y'] + map_box['height'] and map_box['y'] < row_box['y'] + row_box['height']
        assert feature_buttons.evaluate_all('buttons => new Set(buttons.map(button => button.getBoundingClientRect().top)).size === 1')
        expect(shortcuts.get_by_role('button', name='Thành tựu')).to_be_visible()
        expect(shortcuts.get_by_role('button', name='Cài đặt')).to_be_visible()
        shortcuts.get_by_role('button', name='Trang bị').tap()
        expect(feature.locator('[data-hud-panel="equipment"]')).to_be_visible()
        expect(toggle).to_have_attribute('aria-expanded', 'false')
        feature.locator('.hud-dialog-close').tap()

        toggle.tap()
        touch_page.set_viewport_size({'width': 390, 'height': 844})
        expect(toggle).to_be_hidden()
        expect(primary).to_be_hidden()
        expect(fullscreen).to_be_hidden()
        expect(joystick).to_be_hidden()
        expect(right_arrow).to_be_visible()
        expect(slots).to_have_count(8)
        expect(shortcuts).to_be_visible()
        touch_page.set_viewport_size(wide)
        expect(toggle).to_have_attribute('aria-expanded', 'false')
        expect(shortcuts).to_be_hidden()
        mobile_landscape_joystick(touch_page)
        mobile_landscape_fullscreen(touch_page)

        touch_page.add_init_script("""(() => {
          localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van', JSON.stringify({awakened:true, rootIds:['kim']}));
          localStorage.setItem('luyen-kiem:journey:v1:thanh-van', JSON.stringify({tier:'pham-nhan',
            cultivation:{initiation:{learned:true,element:'kim'}},journeys:{'tong-mon':{shownStone:true}}}));
        })()""")
        touch_page.set_viewport_size(viewports[-1])
        touch_page.goto(url + 'index.html?training-check=1#tong-mon')
        ready(touch_page, 'tong-mon', timeout=20000)
        expect(touch_page.locator('#journey-main-title')).to_have_text('Chọn hệ dẫn khí')
        expect(toggle).to_have_class(re.compile(r'training-highlight'))
        toggle.tap()
        roots_shortcut = shortcuts.locator('[data-hud-page="spirit-roots"]')
        expect(roots_shortcut).to_have_class(re.compile(r'training-highlight'))
        expect(roots_shortcut).to_be_in_viewport(ratio=1)
        roots_shortcut.tap()
        expect(feature.locator('[data-hud-panel="spirit-roots"]')).to_be_visible()
    finally:
        touch_page.close()

    desktop_page = browser.new_page(viewport=wide)
    try:
        desktop_page.add_init_script(f'({OBSERVE_CANVAS})()')
        desktop_page.goto(url + '#khe-truc')
        ready(desktop_page, 'khe-truc', timeout=20000)
        expect(desktop_page.locator('#mobile-feature-toggle')).to_be_hidden()
        expect(desktop_page.locator('#mobile-primary-skill')).to_be_hidden()
        expect(desktop_page.locator('#mobile-fullscreen-button')).to_be_hidden()
        expect(desktop_page.locator('#mobile-joystick')).to_be_hidden()
        expect(desktop_page.locator('#hud-shortcuts')).to_be_visible()
        expect(desktop_page.locator('.hud-hotbar .hud-slot:visible')).to_have_count(8)
        expect(desktop_page.locator('.pad')).to_be_hidden()
        assert desktop_page.locator('#account-dialog input').evaluate_all("""inputs =>
            inputs.every(input => parseFloat(getComputedStyle(input).fontSize) < 16)""")
    finally:
        desktop_page.close()


def mobile_landscape_zoom(browser, url):
    page = browser.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True,
                            reduced_motion='reduce')
    try:
        page.add_init_script(f'({OBSERVE_CANVAS})()')
        page.goto(url + '#khe-truc')
        ready(page, 'khe-truc', timeout=20000)
        cdp = page.context.new_cdp_session(page)

        def zoom(scale):
            cdp.send('Emulation.setPageScaleFactor', {'pageScaleFactor': scale})
            page.wait_for_function('scale => Math.abs(visualViewport.scale - scale) < .01', arg=scale)

        def expect_fit(selectors):
            page.wait_for_function("""selectors => {
              const {offsetLeft, offsetTop, width, height} = visualViewport;
              const shell = document.querySelector('.game-shell').getBoundingClientRect();
              if (Math.abs(shell.width - width) > 1 || Math.abs(shell.height - height) > 1) return false;
              return selectors.every(selector => {
                const rect = document.querySelector(selector).getBoundingClientRect();
                return rect.width > 0 && rect.height > 0 &&
                  rect.left >= offsetLeft - 1 && rect.top >= offsetTop - 1 &&
                  rect.right <= offsetLeft + width + 1 && rect.bottom <= offsetTop + height + 1;
              });
            }""", arg=['.game-shell', '#world', *selectors], timeout=5000)

        controls = ['.pad', '#mobile-joystick', '#open-cultivation-hud', '#mobile-primary-skill', '#dash', '#jump',
                    '#minimap-button', '#mobile-feature-toggle', '#mobile-fullscreen-button']
        zoom(1.33)
        expect_fit(controls)
        toggle = page.locator('#mobile-feature-toggle')
        toggle.tap()
        expect(toggle).to_have_attribute('aria-expanded', 'true')
        expect_fit([*controls, '#hud-shortcuts'])
        page.locator('#hud-shortcuts [data-hud-page="equipment"]').tap()
        dialog = page.locator('#feature-dialog[open]')
        expect(dialog.locator('[data-hud-panel="equipment"]')).to_be_visible()
        expect_fit(['#feature-dialog', '#feature-dialog .hud-dialog-close'])
        dialog.locator('.hud-dialog-close').tap()
        page.locator('#mobile-primary-skill').tap()
        expect(page.locator('#combat-status')).to_contain_text('Hoành Trảm')

        zoom(1)
        expect_fit(controls)
        assert page.locator('#account-dialog input').evaluate_all("""inputs =>
            inputs.every(input => parseFloat(getComputedStyle(input).fontSize) >= 16)""")
        page.set_viewport_size({'width': 390, 'height': 844})
        expect(toggle).to_be_hidden()
        zoom(1.33)
        expect(page.locator('.game-shell')).to_have_css('transform', 'none')
        zoom(1)
        expect_fit(['.pad', '#minimap-button', '#hud-shortcuts'])
    finally:
        page.close()


def touch_equipment_hud(page, url):
    page.goto(url + '?debug=1#khe-truc')
    ready(page, 'khe-truc')
    page.locator('#progression-debug-button').tap()
    admin = page.locator('#progression-debug-dialog')
    admin.locator('#debug-grant-materials').tap()
    admin.locator('#debug-close').tap()

    dialog = page.locator('#feature-dialog')
    forge = open_forge(page, touch=True)
    expect_forge_catalog(page, forge)
    assert dialog.evaluate('element => element.scrollWidth <= element.clientWidth + 1')
    forge.locator('[data-forge-rank="huyen"]').tap()
    expect(forge.locator('[data-forge-empty]')).to_have_text('Chưa có công thức Huyền cấp.')
    forge.locator('[data-forge-rank="hoang"]').tap()
    forge_equipment(forge, 'hoang-tung-moc-armor', touch=True)
    dialog.locator('.hud-dialog-close').tap()
    page.locator('#hud-shortcuts [data-hud-page="equipment"]').tap()
    panel = dialog.locator('[data-hud-panel="equipment"]')
    expect(panel).to_be_visible()
    expect_equipment_doll(panel)
    assert dialog.evaluate('element => element.scrollWidth <= element.clientWidth + 1')
    armor_slot = panel.locator('[data-equipment-slot="armor"]')
    armor_slot.tap()
    armor = panel.locator('[data-equipment-item="hoang-ha-armor"]')
    expect_equipment_icon(armor.locator('img[data-equipment-item-image]'), 'hoang-ha-armor')
    armor.tap()
    expect_equipment_icon(panel.locator('img[data-equipment-preview-image]'), 'hoang-ha-armor')
    panel.locator('[data-equipment-action="equip"]').tap()
    expect(dialog).to_be_visible()
    expect(page.locator('#hero-health-value')).to_have_text('100 / 108')
    armor_icon = armor_slot.locator('img[data-equipment-slot-image]')
    expect_equipment_icon(armor_icon, 'hoang-ha-armor')
    expect_equipment_frame(armor_icon, 'ha')
    dialog.locator('.hud-dialog-close').tap()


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
    # Cánh phải có miệng động phủ ở phía nam, nên xuất phát từ lối đi sát chân tường.
    for x, y in ((720, 1020), (932, 1004)):
        with desert_spawn(page, x, y):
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
    with BrowserTestServer(('127.0.0.1', 0), handler) as server:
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
                tong_mon_awakening(browser, url)
                mandatory_cultivation_hud(browser, url)
                alchemy_separate_from_cultivation(browser, url)
                mandatory_forge_booster(browser, url)
                linh_tri_quest(browser, url)
                chapter_quest_dialogues_and_journal(browser, url)
                snow_loads_with_cached_sword_environment(browser, url)
                chapter_snow_patrol(browser, url)
                chapter_route_retries_map_downloads(browser, url)
                tong_mon_uses_loaded_images_if_explicit_decode_fails(browser, url)
                tong_mon_starts_with_cached_engine_without_practice_path(browser, url)
                chapter_route_recovers_after_map_error(browser, url)
                cultivation_hud(desktop_page)
                after_initiation(desktop_page)
                navigation_hud(desktop_page)
                cultivation_admin(desktop_page)
                spirit_roots_hud(desktop_page, url)
                skills_hud(desktop_page, url)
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
                forge_probability(desktop_page, url)
                enhancement_hud(desktop_page, url)
                equipment_hud(desktop_page, url)
                progression_hud(desktop_page, url)
                touch_page.goto(url)
                after_initiation(touch_page)
                touch(touch_page, url)
                mobile_landscape_hud(browser, url)
                mobile_landscape_zoom(browser, url)
                spirit_roots_hud(touch_page, url, touch=True)
                skills_hud(touch_page, url, touch=True)
                touch_equipment_hud(touch_page, url)
                enhancement_hud(touch_page, url, touch=True)
                touch_progression_hud(touch_page, url)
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
