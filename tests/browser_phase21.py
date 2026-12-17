"""Kiểm tra tu offline, thiết lập săn, bố trí cảm ứng và Kiếm phổ."""
import os
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from browser_smoke import BrowserTestServer, QuietHandler, ROOT


def check_layout(browser, url, width, height):
    mobile = width < 900
    page = browser.new_page(viewport=dict(width=width, height=height),
                            is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""if (!localStorage.getItem('luyen-kiem:journey:v1:thanh-van')) {
   localStorage.setItem('luyen-kiem:spirit-roots:v1:thanh-van',JSON.stringify({awakened:true,rootIds:['kim']}));
   localStorage.setItem('luyen-kiem:journey:v1:thanh-van',JSON.stringify({tier:'luyen-khi-4',journeys:{realm:{kept:[],retreat:{since:Date.now()-90000,used:0,element:'kim'}},'chuong-1':{flags:['guided-start']},'tong-mon':{sealed:true}},cultivation:{initiation:{learned:true,element:'kim'}}}));
  }""")
    page.goto(url+'#rung-tuyet')
    report = page.locator('#retreat-report[open]')
    expect(report).to_be_visible(timeout=25000)
    expect(report).to_contain_text('Linh căn Kim')
    assert 0.089 <= report.locator('progress').evaluate('el => el.value') < 0.15
    report.locator('button').click()
    page.locator('#settings-button').evaluate('b => b.click()')
    page.locator('[aria-controls=controls-panel]').click()
    page.locator('#hunt-camp').select_option('nearest')
    page.locator('#hunt-priority').select_option('elite')
    scale = page.locator('#touch-scale')
    scale.press('ArrowRight')
    scale.press('ArrowRight')
    page.keyboard.press('Escape')
    if mobile:
        expect(page.locator('.game-shell .pad')).to_have_css('scale', '1.1')
    auto = page.locator('#auto-combat-button')
    auto.click()
    expect(auto).to_have_attribute('aria-pressed', 'true')
    auto.click()
    page.locator('[data-hud-page=skills]').first.evaluate('b => b.click()')
    page.locator('[data-skills-page=book]').click()
    expect(page.locator('.study-phase')).to_have_text(
        ['Nhập môn', 'Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên Mãn'])
    page.reload()
    expect(page.locator('#hunt-priority')).to_have_value('elite', timeout=25000)
    expect(scale).to_have_value('110')
    expect(report).to_have_count(0)
    assert not errors, errors
    page.close()
    print(f'PASS {width}x{height}', flush=True)


def main():
    handler = partial(QuietHandler, directory=ROOT.parent)
    with BrowserTestServer(('127.0.0.1', 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
                url = f'http://127.0.0.1:{server.server_port}/{ROOT.name}/'
                for size in [(844, 390), (1366, 768), (667, 375)]:
                    check_layout(browser, url, *size)
                browser.close()
        finally:
            server.shutdown()
            worker.join()


if __name__ == '__main__':
    main()
