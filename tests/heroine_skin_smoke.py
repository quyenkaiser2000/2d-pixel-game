import os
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
  window.heroineSheets = new Map();
  window.smoothedHeroine = false;
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const sheet = image.src?.split('/nu-kiem-tu/')[1];
    if (this.canvas.id === 'world' && sheet && args.length === 8) {
      const [x, y, width, height] = args;
      const mirrored = this.getTransform().a < 0;
      window.lastHeroineFrame = [sheet, y / height, x / width, mirrored].join(':');
      window.heroineFrames.add(window.lastHeroineFrame);
      window.heroineSheets.set(sheet, image);
      window.smoothedHeroine ||= this.imageSmoothingEnabled;
    }
    return drawImage.call(this, image, ...args);
  };
}"""


@contextmanager
def serve_game():
    with TemporaryDirectory(prefix='luyen-kiem-skin-test-') as data:
        env = dict(os.environ, PORT='0', HOST='127.0.0.1',
                   GAME_DB_FILE=f'{data}/game.sqlite', GAME_DATA_FILE=f'{data}/accounts.json')
        env.pop('DATABASE_URL', None)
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


def create_heroine(page, url):
    page.goto(url + '/#khe-truc')
    page.get_by_label('Tên đăng nhập').fill('skin_smoke')
    page.get_by_label('Mật khẩu').fill('test-only-password')
    page.get_by_role('button', name='Đăng ký', exact=True).click()
    page.get_by_label('Kiếm tu nữ').check()
    page.get_by_label('Tên nhân vật').fill('Kiếm Khách')
    page.get_by_role('button', name='Tạo nhân vật', exact=True).click()
    expect(page.locator('#minimap-title')).to_have_text('Võ Quán Khê Trúc')
    wait_for_frames(page, 'mac-dinh.webp', 0, [0])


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
    page.keyboard.press('KeyV')
    expect(page.locator('#hud-meditate')).to_have_attribute('aria-pressed', 'true')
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
            wait_for_frames(page, move_sheet, row, range(1, 5))
        finally:
            for key in keys:
                page.keyboard.up(key)
        page.wait_for_function('window.lastHeroineFrame?.endsWith(":0:false")')

    page.keyboard.down('KeyS')
    page.keyboard.down('KeyA')
    try:
        page.keyboard.press('Space')
    finally:
        page.keyboard.up('KeyS')
        page.keyboard.up('KeyA')
    wait_for_frames(page, move_sheet, 7, range(8, 12))
    page.keyboard.press('Shift')
    wait_for_frames(page, move_sheet, 7, range(5, 8))
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    expect(page.locator('#dash')).not_to_have_class(re.compile(r'\bcooldown\b'))

    page.evaluate('heroineFrames.clear()')
    page.keyboard.press('Space')
    wait_for_frames(page, move_sheet, 7, [9])
    page.keyboard.press('Shift')
    expect(page.locator('#combat-status')).to_contain_text('Lướt trên không')
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')
    page.wait_for_function('sheet => window.lastHeroineFrame === sheet + ":7:0:false"', arg=move_sheet)
    for _ in range(3):
        page.keyboard.press('KeyJ')
    for row in range(3, 6):
        wait_for_frames(page, attack_sheet, row, range(4), mirrored=True)
    expect(page.locator('#combat-status')).to_have_text('Võ Quán Khê Trúc')


def run(skin='truc-anh'):
    move_sheet, attack_sheet = f'{skin}.webp', f'{skin}-chem.webp'
    with serve_game() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        desktop = browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        desktop.on('pageerror', lambda error: errors.append(str(error)))
        desktop.add_init_script(f'({OBSERVE_HEROINE})()')
        create_heroine(desktop, url)
        equip_skin(desktop, skin)
        check_desktop_moves(desktop, move_sheet, attack_sheet)
        move_height = desktop.evaluate('sheet => heroineSheets.get(sheet).naturalHeight / 8', move_sheet)
        verify_atlas(desktop, move_sheet, 16, 8, move_height * 6 / 7, move_height)
        verify_atlas(desktop, attack_sheet, 4, 15, 216, 192)
        assert not desktop.evaluate('window.smoothedHeroine')

        mobile = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                     storage_state=desktop.context.storage_state()).new_page()
        mobile.on('pageerror', lambda error: errors.append(str(error)))
        desktop.close()
        mobile.add_init_script(f'({OBSERVE_HEROINE})()')
        mobile.goto(url + '/#rung-tuyet')
        expect(mobile.locator('#minimap-title')).to_have_text('Rừng Tuyết')
        wait_for_frames(mobile, move_sheet, 0, [0])
        mobile.locator('#jump').tap()
        wait_for_frames(mobile, move_sheet, 0, range(8, 12))
        mobile.locator('#dash').tap()
        wait_for_frames(mobile, move_sheet, 0, range(5, 8))
        mobile.locator('button[data-cast-slot="1"]').tap()
        wait_for_frames(mobile, attack_sheet, 0, range(4))
        assert not mobile.evaluate('window.smoothedHeroine')
        assert not errors, errors
        browser.close()
    print(f'{skin}: đã kiểm tra ngoại trang, 8 hướng, 3 đòn, nhảy, lướt và ngồi thiền.')


if __name__ == '__main__':
    run()
