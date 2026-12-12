"""Exercise Kiếm Tu rendering in Chrome. Use --root to compare another checkout.

BROWSER_EXECUTABLE=/usr/bin/chromium python tests/sword_crowd_smoke.py

Each 2.5 s trial renders one local hero and 9, 19 or 29 opponents on Khê Trúc.
The production sprite renderers and combat simulation consume synthetic server
snapshots at 20 Hz. Timing includes browser frames and excludes network and DOM
HUD. Work time measures simulation and draw calls before the next animation frame.
Mobile mode emulates landscape layout and touch, not a phone CPU or GPU.
"""

import argparse
import os
from functools import partial
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright
from browser_smoke import ROOT, BrowserTestServer, QuietHandler


SETUP = """async () => {
  const {loadAtlases}=await import('/src/engine/assets.js');
  const {swordsmanFiles}=await import('/src/characters/atlas.js');
  const {createSwordsman}=await import('/src/characters/swordsman.js');
  const {createSwordsmanRenderer}=await import('/src/characters/render-swordsman.js');
  const {createCombat}=await import('/src/skills/combat.js');
  const {createSwordControls}=await import('/src/skills/sword-action-buffer.js');
  const {createSwordEffects}=await import('/src/effects/sword-environment.js');
  const {castPoseDuration}=await import('/src/skills/sword-poses.js');
  const {techniques}=await import('/src/skills/sword-combo.js');
  const {createPresenceTimeline}=await import('/src/net/presence-timeline.js');
  const {createPvp}=await import('/src/net/pvp.js');
  const {presence}=await import('/src/net/presence.js');
  const {maps}=await import('/src/maps/index.js');
  const map=maps.get('khe-truc');
  const {createMap}=await map.load();
  const atlases=await loadAtlases({...swordsmanFiles,...map.assets});
  const canvas=document.createElement('canvas');
  document.body.replaceChildren(canvas);
  document.body.style.margin='0';
  document.head.insertAdjacentHTML('beforeend','<meta name="viewport" content="width=device-width">');
  canvas.style.cssText='width:100vw;height:100vh;display:block';
  // Khê Trúc has a 1920-pixel minimum backing width and 360 logical units of height.
  const aspect=innerWidth/innerHeight;
  canvas.width=Math.max(1920,Math.round(innerWidth*devicePixelRatio/16)*16);
  canvas.height=Math.round(canvas.width/aspect);
  const ctx=canvas.getContext('2d');
  const scale=canvas.width/(360*aspect);
  ctx.scale(scale,scale);
  const world=createMap(ctx,atlases);
  const looks=[['male','default'],['male','lam-phong'],['female','default'],
    ['female','nguyet-hoa'],['female','truc-anh']];
  // The second sweep keeps all counts below the old client's per-skill caps.
  const actions=['moon-sword','flying-sword','sword-domain','heaven-blade','golden-wolf','heaven-sword','moon-sword'];
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));

  function launch(combat,{id,x,y,d,action}) {
    switch (action) {
      case 'flying-sword':
        return combat.addRemoteFlyingSword({id,x,y,direction:d,caster:id,target:()=>undefined});
      case 'sword-domain': return combat.addRemoteSwordDomain({id,x,y});
      case 'moon-sword': return combat.addRemoteMoonSword(x,y);
      case 'golden-wolf': return combat.syncGoldenWolf({x,y,d},false);
      case 'heaven-sword': return combat.addRemoteHeavenSword(x,y,id,1);
      case 'heaven-blade': return combat.addRemoteHeavenBlade({id,x,y,aim:{x:d,y:0},caster:id});
    }
  }

  function snapshot(peer,ms) {
    const {id,x,y,d,appearance,skin,action}=peer;
    const t=ms/1000, duration=castPoseDuration[action];
    const stride=action==='sword-domain' ? Math.max(0,t-duration) : t;
    const state={id,appearance,skin,d,n:'Kiếm Tu '+id,h:150,mh:150,
      x:x+Math.sin(stride*3)*d*18,y:y+Math.sin(stride*4)*8};
    if (t>=0 && t<duration) state.sc=[action,d,t];
    // Follow the opening cast with the moving three-hit combo.
    let age=t-duration;
    for (const [index,technique] of techniques.entries()) {
      if (age<0) break;
      if (age<technique.end) { state.f=[index,d,age]; break; }
      age-=technique.end;
    }
    peer.state=state;
    peer.timeline.push(state,ms,ms);
  }

  window.crowdTrial=async count=>{
    const axes={x:1,y:0}, input={axes:()=>axes};
    const actor=createSwordsman(world.spawn,world.canWalk,world.leavesFootprint,input);
    const {hero}=actor, hud={showStatus(){},showTarget(){}};
    const effects=createSwordEffects(ctx,world,hero,{matches:false});
    const combat=createCombat(actor,world,input,effects,hud,atlases);
    const pvp=createPvp({ctx,atlases,effects,hero,hud,canWalk:world.canWalk});
    const controls=createSwordControls(combat,hero,{cancel(){}},pvp,input,hud);
    const renderer=pvp.attach(combat,createSwordsmanRenderer(ctx,atlases,hero,combat,effects));
    const draw=world.createRenderer(actor,renderer,effects);
    const remotes=presence.remotes();
    try {
      for (let id=1;id<count;id++) {
        const [appearance,skin]=looks[id%looks.length];
        const x=hero.x+(id%6-2.5)*63,y=hero.y-98+Math.floor(id/6)*40;
        const peer={id,x,y,d:x<hero.x ? 1:-1,appearance,skin,action:actions[id%actions.length],
          shown:{x,y},timeline:createPresenceTimeline()};
        remotes.set(id,peer);
        for(let ms=-150;ms<=0;ms+=50) snapshot(peer,ms);
      }
      // Exclude the initial map and atlas upload. Include the first cast upload.
      for(let i=0;i<6;i++) {
        await raf();
        pvp.update(0,0);
        draw(0,0);
      }
      let prev=await raf(), start=prev, nextSample=50, combo=false;
      if (!controls.castMoonSword()) throw Error('Local cast rejected');
      for (const peer of remotes.values()) launch(combat,peer);
      const frames=[], costs=[];
      let localMoved=false;
      while (prev-start<2500) {
        const tick=performance.now(), age=prev-start;
        while (nextSample<=age) {
          for (const peer of remotes.values()) snapshot(peer,nextSample);
          nextSample+=50;
        }
        axes.x=Math.cos(age/300)>0 ? 1:-1;
        const elapsed=frames.at(-1)??16.67, dt=Math.min(.05,elapsed/1000);
        combat.sampleRenderFrame(elapsed);
        if (!combo && age>800 && controls.attack()) {
          if (!controls.attack() || !controls.attack()) throw Error('Combo queue rejected');
          combo=true;
        }
        controls.advanceCombat(dt);
        localMoved ||= Math.abs(hero.x-world.spawn[0])>1;
        // Snapshot timestamps and interpolation share the same trial-relative clock.
        pvp.update(age,dt);
        for (const peer of remotes.values()) {
          peer.moved ||= Math.hypot(peer.shown.x-peer.x,peer.shown.y-peer.y)>1;
        }
        draw(dt,prev/1000);
        costs.push(performance.now()-tick);
        const now=await raf();
        frames.push(now-prev);
        prev=now;
      }
      const moved=[...remotes.values()].filter(peer=>peer.moved).length;
      if (moved!==count-1 || !combo || !localMoved) throw Error('Missing movement or combo '+[moved,count,combo,localMoved]);
      const percentile=(values,q)=>values.slice().sort((a,b)=>a-b)[Math.ceil(q*values.length)-1];
      return {frames:frames.length,fps:1000*frames.length/(prev-start),
        p50:percentile(frames,.50),p95:percentile(frames,.95),worst:Math.max(...frames),
        stalls:frames.filter(ms=>ms>50.1).length,work:percentile(costs,.95)};
    } finally {
      pvp.dispose();
      remotes.clear();
    }
  };
}"""


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--counts', type=int, nargs='+', choices=(10, 20, 30), default=[10, 20, 30])
    args = parser.parse_args()
    handler = partial(QuietHandler, directory=args.root)
    with BrowserTestServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        try:
            for name, width, height, mobile in [('desktop', 1280, 720, False), ('mobile', 844, 390, True)]:
                page = browser.new_page(viewport={'width': width, 'height': height},
                                        is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
                failures = []
                page.on('pageerror', lambda error: failures.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/README.md')
                page.evaluate(SETUP)
                for count in args.counts:
                    result = page.evaluate('count=>window.crowdTrial(count)', count)
                    assert not failures, failures
                    print(f'{name:7} {count:2} actors  {result["fps"]:4.1f} FPS  '
                          f'p50 {result["p50"]:5.1f} ms  p95 {result["p95"]:5.1f} ms  '
                          f'worst {result["worst"]:5.1f} ms  >50 ms {result["stalls"]}/{result["frames"]}  '
                          f'work p95 {result["work"]:.1f} ms', flush=True)
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    run()
