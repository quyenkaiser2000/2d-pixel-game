"""Exercise the dungeon panel and real map admissions in two Chromium sessions."""
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import tempfile

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]

CLIENT = """async index => {
  const {bindDungeons} = await import('/src/ui/dungeons.js');
  const {bindDungeonFollow} = await import('/src/ui/dungeon-follow.js');
  const {account} = await (await fetch('/api/account')).json();
  const tab = String(index).repeat(36);
  async function call(path, body) {
    const response = await fetch('/api/'+path, {
      method:body?'POST':'GET', body:JSON.stringify(body),
      headers:{'Content-Type':'application/json','X-Game-Session':account.session,'X-Game-Tab':tab}
    });
    const data = await response.json();
    if (!response.ok) throw Error(JSON.stringify(data));
    return data;
  }
  await call('play',{action:'claim'});
  const ws = new WebSocket('ws://'+location.host+'/ws?tab='+tab+'&session='+account.session);
  const listeners = [];
  const presence = {onSocial:f=>listeners.push(f)};
  let request = 0;
  ws.onmessage = e => {
    const data = JSON.parse(e.data);
    if (data.t==='social') listeners.forEach(f=>f(data));
  };
  window.field = (action,extra={})=>ws.send(JSON.stringify({t:'social',op:'field',action,...extra}));
  presence.onSocial(data=>{
    if (data.partyInvite) field('join',{token:data.partyInvite.token});
    if ('team' in data) window.teamSize=data.team?.members.length??0;
  });
  window.travel = m => new Promise((resolve,reject)=>{
    const id = ++request;
    function reply(e) {
      const data = JSON.parse(e.data);
      if (data.t!=='travel-result' || data.request!==id) return;
      ws.removeEventListener('message',reply);
      if (!data.position) return reject(Error(data.message));
      window.activeMap = m;
      resolve();
    }
    ws.addEventListener('message',reply);
    ws.send(JSON.stringify({t:'map',m,request:id}));
  });
  const options = {
    presence, openDialog:d=>d.showModal(), inviteDialog:document.querySelector('#party-invite-dialog'),
    activeMap:()=>window.activeMap, online:()=>true, showStatus:console.log,
    load:()=>call('dungeons'), updateParty:(action,id,mode,deadline)=>call('party',{action,id,mode,deadline}),
    async enter(id,mode) {
      const result = await call('dungeons/enter',{id,mode});
      await travel(id);
      return result;
    }
  };
  window.panel = bindDungeons(document.querySelector('#dungeons-dialog'),options);
  bindDungeonFollow({...options,known:()=>true,inside:id=>window.activeMap===id});
  if (ws.readyState!==1) await new Promise(resolve=>ws.onopen=resolve);
  await travel('tong-mon');
}"""


def exercise(browser, url, cookies, db):
    pages = []
    for index, cookie in enumerate(cookies.values()):
        page = browser.new_page()
        pages.append(page)
        name, value = cookie.split('=', 1)
        page.context.add_cookies([dict(name=name, value=value, url=url)])
        page.route('**/src/start.js', lambda route: route.fulfill(content_type='text/javascript', body=''))
        page.goto(url, wait_until='domcontentloaded')
        page.evaluate(CLIENT, index)
    leader, member = pages
    for destination in ['dong-bang-mach', 'van-moc']:
        if destination == 'van-moc':
            leader.wait_for_timeout(2100)  # Server limits consecutive invitations to one per two seconds.
        # Leaving removes membership. Re-form the team without reloading either tab.
        target = db.execute("select id from accounts where username='member'").fetchone()[0]
        leader.evaluate("target=>field('invite',{target})", target)
        for page in pages:
            page.wait_for_function('window.teamSize===2', timeout=5000)
        leader.evaluate("panel.open('dong-bang-mach')")
        if destination == 'van-moc':
            leader.locator('[data-dungeons-list] button').filter(has_text='Vạn Mộc').click()
            expect(leader.locator('[data-dungeon-name]')).to_contain_text('Vạn Mộc')
        start = leader.locator('[data-dungeon-enter]')
        expect(start).to_have_text('Mở bí cảnh')
        expect(start).to_be_enabled()
        start.click()
        for page in pages:
            expect(page.locator('#dungeon-check')).to_be_visible()
        member.click('#dungeon-check [data-ready]')
        expect(leader.locator('#dungeon-check .accepted')).to_have_count(1)
        assert not db.execute('select id from dungeon_runs where completed_at is null').fetchone()
        leader.click('#dungeon-check [data-ready]')
        for page in pages:
            page.wait_for_function('id=>window.activeMap===id', arg=destination, timeout=6000)
        for page in pages:
            page.evaluate("travel('tong-mon')")
        assert not db.execute('select account_id from party_members').fetchone()
        for page in pages:
            page.wait_for_function('window.teamSize===0', timeout=5000)
        print(destination, 'OK')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        seed = """import {seedLegacyAccounts} from './tests/helpers/seed.js';
          const users=['leader','member'].map(username=>({username,progress:{tier:'luyen-khi-7'}}));
          console.log(JSON.stringify((await seedLegacyAccounts(process.argv[1],users)).cookies));"""
        cookies = json.loads(subprocess.check_output(['node','--input-type=module','-e',seed,folder], cwd=ROOT))
        database = Path(folder) / 'accounts.sqlite'
        env = dict(os.environ, PORT='0', HOST='127.0.0.1', DATABASE_URL='',
                   GAME_DB_FILE=str(database), GAME_DATA_FILE=str(Path(folder)/'accounts.json'))
        with subprocess.Popen(['node','scripts/serve.mjs'], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True) as server:
            try:
                url = server.stdout.readline().strip()
                browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE') or shutil.which('chromium'))
                with sqlite3.connect(database) as db:
                    exercise(browser, url, cookies, db)
                browser.close()
            finally:
                server.terminate()
