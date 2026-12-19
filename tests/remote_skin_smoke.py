import os
from costume_observer import TRACK_FRAMES
from playwright.sync_api import expect, sync_playwright

from heroine_skin_smoke import equip_skin, login, serve_game

OBSERVE_SPRITES = """() => {
  window.drawnCharacterSheets = new Set();
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
    const [sheet,rect]=sourceFrame(source,args);
    if (this.canvas.id === 'world' && rect.length === 8 && sheet.src) {
      drawnCharacterSheets.add(new URL(sheet.src).pathname);
    }
    return drawImage.call(this, source, ...args);
  };
}"""


def observe_character(page, url, username, name):
    page.add_init_script(f'({TRACK_FRAMES})(); ({OBSERVE_SPRITES})()')
    login(page, url, username)
    expect(page.locator('#hero-name')).to_have_text(name)


def wait_for_sheet(page, filename):
    page.wait_for_function('path => drawnCharacterSheets.has("/assets/characters/" + path)',
                           arg=filename, timeout=8000)


def run():
    with serve_game() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        male = browser.new_page(viewport={'width': 1280, 'height': 800})
        female = browser.new_page(viewport={'width': 1280, 'height': 800})
        observe_character(male, url, 'remote_male', 'Lam Phong')
        observe_character(female, url, 'remote_female', 'Trúc Ảnh')
        wait_for_sheet(female, 'thanh-van/walk-288.webp')
        wait_for_sheet(male, 'nu-kiem-tu/mac-dinh-walk-288.webp')

        equip_skin(male, 'lam-phong')
        equip_skin(female, 'truc-anh')
        wait_for_sheet(female, 'lam-phong/dung-288.webp')
        wait_for_sheet(male, 'nu-kiem-tu/truc-anh-dung-288.webp')

        # Reconnect with skins already equipped, without an equip request in either new socket.
        female.reload()
        wait_for_sheet(female, 'lam-phong/dung-288.webp')
        wait_for_sheet(female, 'nu-kiem-tu/truc-anh-dung-288.webp')
        assert not female.evaluate('drawnCharacterSheets.has("/assets/characters/nu-kiem-tu/mac-dinh-walk-288.webp")')
        browser.close()
    print('Hai tài khoản thấy đúng Lam Phong và Trúc Ảnh khi đổi skin và tải lại.')


if __name__ == '__main__':
    run()
