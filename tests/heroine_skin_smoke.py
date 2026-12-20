import os
from costume_observer import TRACK_FRAMES
import re
import subprocess
from contextlib import contextmanager
from pathlib import Path
from select import select
from tempfile import TemporaryDirectory

from playwright.sync_api import TimeoutError, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OBSERVE_HEROINE = """() => {
  window.heroineFrames = new Set();
  window.attackSequence = [];
  window.heroineSheets = new Map();
  window.smoothedHeroine = false;
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const [source,rect]=sourceFrame(image,args);
    const sheet = source.src?.split('?')[0].split('/nu-kiem-tu/')[1];
    if (this.canvas.id === 'world' && sheet && rect.length === 8) {
      const [x, y, width, height] = rect;
      const mirrored = this.getTransform().a < 0;
      window.lastHeroineFrame = [sheet, y / height, x / width, mirrored].join(':');
      window.heroineFrames.add(window.lastHeroineFrame);
      // The translucent copies behind Xuyên Tuyết use its windup column.
      if (sheet.endsWith('-chem.webp') && this.globalAlpha > .25 && attackSequence.at(-1) !== lastHeroineFrame)
        attackSequence.push(lastHeroineFrame);
      window.heroineSheets.set(sheet, source);
      window.smoothedHeroine ||= this.imageSmoothingEnabled;
    }
    return drawImage.call(this, image, ...args);
  };
}"""


# Online players resume at the position on the server. New accounts start
# at Tông Môn with a mandatory tutorial that locks the combat controls.
SKIN_FIXTURE = """
import {openAccountStore} from './scripts/account-store.mjs';
import {scryptSync} from 'node:crypto';
const store = await openAccountStore(process.env.GAME_DB_FILE);
const salt = 'skin-test';
const passwordHash = scryptSync('test-only-password',salt,64).toString('hex');
for (const [username,name,appearance] of [
  ['skin_smoke','Kiếm Khách','female'],
  ['remote_male','Lam Phong','male'],
  ['remote_female','Trúc Ảnh','female']
]) {
  store.openSession(username,{salt,passwordHash},username,Date.now()+60000);
  await store.createCharacter(username,{name,appearance});
  const progress = {tier:'luyen-khi-2',spiritRoots:{awakened:true,rootIds:['kim']},
    cultivation:{initiation:{learned:true,practiced:true,element:'kim'}},
    location:{map:'khe-truc',x:640,y:358}};
  const result = await store.save(username,0,progress,undefined,{trusted:true});
  if (result.status!==200) throw Error('Could not prepare skin fixture');
  store.closeSession(username);
}
await store.close();
"""


@contextmanager
def serve_game():
    with TemporaryDirectory(prefix='luyen-kiem-skin-test-') as data:
        env = dict(os.environ, PORT='0', HOST='127.0.0.1',
                   GAME_DB_FILE=f'{data}/game.sqlite', GAME_DATA_FILE=f'{data}/accounts.json')
        env.pop('DATABASE_URL', None)
        subprocess.run(['node', '--input-type=module', '-e', SKIN_FIXTURE], cwd=ROOT, env=env, check=True)
        with subprocess.Popen(['node', 'scripts/serve.mjs'], cwd=ROOT, env=env,
                              stdout=subprocess.PIPE, text=True) as server:
            try:
                ready, _, _ = select([server.stdout], [], [], 15)
                url = server.stdout.readline().strip() if ready else ''
                assert url.startswith('http://127.0.0.1:'), f'Game server failed to start: {url}'
                yield url
            finally:
                server.terminate()
                server.wait(timeout=10)


def wait_for_frames(page, sheet, row, columns, mirrored=False):
    try:
        page.wait_for_function(
            """([sheet, row, columns, mirrored]) =>
              columns.every(column => heroineFrames.has([sheet, row, column, mirrored].join(':')))""",
            arg=[sheet, row, list(columns), mirrored], timeout=5000,
        )
    except TimeoutError as error:
        actual = page.evaluate(
            'sheet => [...heroineFrames].filter(frame => frame.startsWith(sheet + ":"))', sheet,
        )
        raise AssertionError(f'{sheet}, row {row}, columns {list(columns)}, mirrored {mirrored}: {actual}') from error


def verify_atlas(page, sheet, columns, rows, width, height):
    result = page.evaluate("""([name, columns, rows, width, height]) => {
      const image = heroineSheets.get(name);
      const actual = [image.naturalWidth, image.naturalHeight];
      if (actual[0] !== columns * width || actual[1] !== rows * height) return {actual};
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      const emptyFrames = [];
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(image, column * width, row * height, width, height, 0, 0, width, height);
          const data = ctx.getImageData(0, 0, width, height).data;
          let opaque = 0;
          let transparent = 0;
          for (let i = 3; i < data.length; i += 4) {
            opaque += data[i] === 255;
            transparent += data[i] === 0;
          }
          if (opaque < 100 || transparent < 100) emptyFrames.push([row, column]);
        }
      }
      return {emptyFrames};
    }""", [sheet, columns, rows, width, height])
    assert result == {'emptyFrames': []}, (sheet, result)


def login(page, url, username):
    page.goto(url + '/#khe-truc')
    page.get_by_label('Tên đăng nhập').fill(username)
    page.get_by_label('Mật khẩu').fill('test-only-password')
    page.get_by_role('button', name='Đăng nhập', exact=True).click()
    expect(page.locator('#minimap-title')).to_have_text('Võ Quán Khê Trúc', timeout=25000)
    expect(page.locator('#map-transition')).to_be_hidden(timeout=15000)


def equip_skin(page, skin):
    page.locator('[data-hud-page="character"]').click()
    page.get_by_role('button', name='Ngoại trang', exact=True).click()
    option = page.locator(f'[data-skin="{skin}"]')
    option.click()
    expect(page.locator('[data-preview-skin]')).to_have_attribute('data-preview-skin', skin)
    for image in [option.locator('img'), page.locator('[data-appearance-image]')]:
        assert image.evaluate('image => image.decode().then(() => image.naturalWidth > 0)')
    page.get_by_role('button', name='Mặc trang phục', exact=True).click()
    expect(option.locator('[data-skin-state]')).to_be_visible()
    page.get_by_role('button', name='Đóng bảng thông tin').click()


def check_desktop_moves(page, move_sheet, attack_sheet):
    new = move_sheet.endswith('-288.webp')
    action_sheet = 'truc-anh-move-288.webp' if move_sheet.startswith('truc-anh') else 'nguyet-hoa-action-288.webp'
    page.keyboard.press('KeyV')
    expect(page.locator('#hud-meditate')).to_have_attribute('aria-pressed', 'true')
    if move_sheet.startswith('nguyet-hoa'):
        wait_for_frames(page, move_sheet, 0, [9])
    elif new:
        wait_for_frames(page, 'truc-anh-extra-288.webp', 0, [0])
    else:
        wait_for_frames(page, move_sheet, 0, range(12, 16))
    page.keyboard.press('KeyV')
    expect(page.locator('#hud-meditate')).to_have_attribute('aria-pressed', 'false')

    directions = [
        (0, ['KeyS']), (4, ['KeyW']),
        (1, ['KeyS', 'KeyD']), (5, ['KeyW', 'KeyA']),
        (2, ['KeyD']), (6, ['KeyA']),
        (3, ['KeyW', 'KeyD']), (7, ['KeyS', 'KeyA']),
    ]
    for row, keys in directions:
        for key in keys:
            page.keyboard.down(key)
        try:
            if new:
                wait_for_frames(page, move_sheet, min(row, 8-row), range(1, 9), mirrored=row>4)
            else:
                wait_for_frames(page, move_sheet, row, range(1, 5))
        finally:
            for key in keys:
                page.keyboard.up(key)
        page.wait_for_function('mirror => window.lastHeroineFrame?.endsWith(":0:" + mirror)', arg=new and row>4)

    page.keyboard.down('KeyS')
    page.keyboard.down('KeyA')
    try:
        page.keyboard.press('Space')
    finally:
        page.keyboard.up('KeyS')
        page.keyboard.up('KeyA')
    if new:
        wait_for_frames(page, action_sheet, 1, [0, 2], mirrored=True)
    else:
        wait_for_frames(page, move_sheet, 7, range(8, 12))
    page.keyboard.press('Shift')
    if new:
        wait_for_frames(page, action_sheet, 1, [0, 1], mirrored=True)
    else:
        wait_for_frames(page, move_sheet, 7, range(5, 8))
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    expect(page.locator('#dash')).not_to_have_class(re.compile(r'\bcooldown\b'))

    page.evaluate('heroineFrames.clear()')
    page.keyboard.press('Space')
    if new:
        wait_for_frames(page, action_sheet, 1, [2], mirrored=True)
    else:
        wait_for_frames(page, move_sheet, 7, [9])
    page.keyboard.press('Shift')
    expect(page.locator('#combat-status')).to_contain_text('Lướt trên không')
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    idle = ':1:0:true' if new else ':7:0:false'
    page.wait_for_function('frame => window.lastHeroineFrame === frame', arg=move_sheet + idle)
    page.evaluate('attackSequence.length = 0')
    for _ in range(3):
        page.keyboard.press('KeyJ')
    if new:
        wait_for_frames(page, attack_sheet, 1, [0, 1, 2, 3, 5], mirrored=True)
    else:
        for row in range(3, 6):
            wait_for_frames(page, attack_sheet, row, range(4), mirrored=True)
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')


def run(skin='truc-anh'):
    move_sheet, attack_sheet = f'{skin}.webp', f'{skin}-chem.webp'
    new = skin in ('truc-anh', 'nguyet-hoa')
    if new:
        move_sheet, attack_sheet = f'{skin}-walk-288.webp', f'{skin}-fight-288.webp'
    with serve_game() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        desktop = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        desktop.on('pageerror', lambda error: errors.append(str(error)))
        desktop.add_init_script(f'({TRACK_FRAMES})(); ({OBSERVE_HEROINE})()')
        login(desktop, url, 'skin_smoke')
        wait_for_frames(desktop, 'mac-dinh-walk-288.webp', 0, [0])
        equip_skin(desktop, skin)
        check_desktop_moves(desktop, move_sheet, attack_sheet)
        if new:
            verify_atlas(desktop, move_sheet, 9 if skin == 'truc-anh' else 10, 5, 288, 336)
            verify_atlas(desktop, attack_sheet, 6, 5, 288, 336)
        else:
            move_height = desktop.evaluate('sheet => heroineSheets.get(sheet).naturalHeight / 8', move_sheet)
            verify_atlas(desktop, move_sheet, 16, 8, move_height * 6 / 7, move_height)
            verify_atlas(desktop, attack_sheet, 4, 15, 216, 192)
        assert not desktop.evaluate('window.smoothedHeroine')

        mobile = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                     storage_state=desktop.context.storage_state()).new_page()
        mobile.on('pageerror', lambda error: errors.append(str(error)))
        desktop.close()
        mobile.add_init_script(f'({TRACK_FRAMES})(); ({OBSERVE_HEROINE})()')
        mobile.goto(url + '/#khe-truc')
        expect(mobile.locator('#minimap-title')).to_have_text('Võ Quán Khê Trúc', timeout=25000)
        expect(mobile.locator('#map-transition')).to_be_hidden(timeout=15000)
        wait_for_frames(mobile, 'truc-anh-dung-288.webp' if skin == 'truc-anh' else move_sheet, 0, [0])
        if new:
            move_sheet = 'truc-anh-move-288.webp' if skin == 'truc-anh' else 'nguyet-hoa-action-288.webp'
        mobile.locator('#jump').tap()
        wait_for_frames(mobile, move_sheet, 0, [0, 2] if new else range(8, 12))
        mobile.locator('#dash').tap()
        wait_for_frames(mobile, move_sheet, 0, [0, 1] if new else range(5, 8))
        mobile.locator('#strike').tap()
        wait_for_frames(mobile, attack_sheet, 0, [0, 1, 5] if new else range(4))
        assert not mobile.evaluate('window.smoothedHeroine')
        assert not errors, errors
        browser.close()
    print(f'{skin}: đã kiểm tra ngoại trang, 8 hướng, 3 đòn, nhảy, lướt và ngồi thiền.')


if __name__ == '__main__':
    run()
