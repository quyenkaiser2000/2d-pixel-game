import os
from playwright.sync_api import expect, sync_playwright

from heroine_skin_smoke import equip_skin, serve_game

OBSERVE_SPRITES = """() => {
  window.drawnCharacterSheets = new Set();
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(source, ...args) {
    if (this.canvas.id === 'world' && args.length === 8 && source.src) {
      drawnCharacterSheets.add(new URL(source.src).pathname);
    }
    return drawImage.call(this, source, ...args);
  };
}"""


def create_character(page, url, username, name, appearance):
    page.add_init_script(f'({OBSERVE_SPRITES})()')
    page.goto(url + '/#khe-truc')
    page.get_by_label('Tên đăng nhập').fill(username)
    page.get_by_label('Mật khẩu').fill('test-only-password')
    page.get_by_role('button', name='Đăng ký', exact=True).click()
    page.get_by_label('Kiếm tu nam' if appearance == 'male' else 'Kiếm tu nữ').check()
    page.get_by_label('Tên nhân vật').fill(name)
    page.get_by_role('button', name='Tạo nhân vật', exact=True).click()
    expect(page.locator('#hero-name')).to_have_text(name)
    expect(page.locator('#map-transition')).to_be_hidden(timeout=20000)


def wait_for_sheet(page, filename):
    page.wait_for_function('path => drawnCharacterSheets.has("/assets/characters/" + path)',
                           arg=filename, timeout=8000)


def run():
    with serve_game() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        male = browser.new_page(viewport={'width': 1280, 'height': 800})
        female = browser.new_page(viewport={'width': 1280, 'height': 800})
        create_character(male, url, 'remote_male', 'Lam Phong', 'male')
        create_character(female, url, 'remote_female', 'Trúc Ảnh', 'female')
        wait_for_sheet(female, 'thanh-van-di-bo.webp')
        wait_for_sheet(male, 'nu-kiem-tu/mac-dinh.webp')

        equip_skin(male, 'lam-phong')
        equip_skin(female, 'truc-anh')
        wait_for_sheet(female, 'lam-phong/chuyen-dong.webp')
        wait_for_sheet(male, 'nu-kiem-tu/truc-anh.webp')

        # Reconnect with skins already equipped, without an equip request in either new socket.
        female.reload()
        wait_for_sheet(female, 'lam-phong/chuyen-dong.webp')
        wait_for_sheet(female, 'nu-kiem-tu/truc-anh.webp')
        assert not female.evaluate('drawnCharacterSheets.has("/assets/characters/nu-kiem-tu/mac-dinh.webp")')
        browser.close()
    print('Hai tài khoản thấy đúng Lam Phong và Trúc Ảnh khi đổi skin và tải lại.')


if __name__ == '__main__':
    run()
