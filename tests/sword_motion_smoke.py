"""Run with BROWSER_EXECUTABLE=/path/to/chromium python tests/sword_motion_smoke.py."""

import os
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_smoke import (ROOT, BrowserTestServer, QuietHandler, OBSERVE_CANVAS,
                           mobile_landscape_joystick, ready, touch)


# Use the production simulation and sprite renderer, advancing one deterministic
# step at a time so a slow machine cannot skip the contact frame under test.
CHECK_SPRITES = """async () => {
  const {loadAtlases} = await import('/src/engine/assets.js');
  const {swordsmanFiles} = await import('/src/characters/atlas.js');
  const {createSwordsman} = await import('/src/characters/swordsman.js');
  const {createSwordsmanRenderer} = await import('/src/characters/render-swordsman.js');
  const {directions, directionFromVector} = await import('/src/characters/directions.js');
  const {createCombat} = await import('/src/skills/combat.js');
  const {techniques} = await import('/src/skills/sword-combo.js');
  const {createSwordEffects} = await import('/src/effects/sword-environment.js');
  let now = 0;
  performance.now = ()=>now;
  const atlases = await loadAtlases(swordsmanFiles);
  const canvas = document.createElement('canvas');
  canvas.width = 288;
  canvas.height = 360;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingEnabled = false;
  let armed = false;
  const draw = ctx.drawImage.bind(ctx);
  ctx.drawImage = (image,...args)=>{
    const atlas = image.dataset?.atlas ?? image.src ?? '';
    if (atlas.includes('chem') || atlas==='sword-side' || atlas==='sword-vertical') {
      if (ctx.imageSmoothingEnabled) throw Error('Blurred attack '+atlas);
      armed = true;
    }
    draw(image,...args);
  };
  const world = {mapWidth:16384, mapHeight:16384, canWalk:()=>true, leavesFootprint:()=>false,
    objects:[], trainingPosts:[], environment:{palette:{cloudLight:[]}, showsGroundTrace:()=>false, emitsWindDust:()=>false}};
  const looks = [['male','default'],['male','lam-phong'],['female','default'],
    ['female','nguyet-hoa'],['female','truc-anh']];
  let count = 0;
  for (const direction of Object.keys(directions).map(Number)) {
    let heading = direction;
    const input = {axes:()=>directions[heading]};
    const actor = createSwordsman([8192,8192],world.canWalk,world.leavesFootprint,input);
    const {hero} = actor;
    const reducedEffects = {matches:false};
    const effects = createSwordEffects(ctx,world,hero,reducedEffects);
    const combat = createCombat(actor,world,input,effects,{showStatus(){}},
      {...atlases, targetDirection:()=>direction});
    // Keep large area effects out of the pixel count. A flash alone should never pass.
    const view = createSwordsmanRenderer(ctx,atlases,hero,combat,effects,{drawSpirit:false});
    function step(frames) {
      for (let i=0; i<frames; i++) {
        now += 1000/60;
        combat.update(1/60);
      }
    }
    function sample(action) {
      for (const [appearance,skin] of looks) {
        Object.assign(hero.player,{appearance,skin});
        for (const reduced of [false,true]) {
          reducedEffects.matches = reduced;
          ctx.resetTransform();
          ctx.clearRect(0,0,canvas.width,canvas.height);
          ctx.setTransform(3,0,0,3,144-3*Math.round(hero.x),318-3*Math.round(hero.y));
          armed = false;
          view.drawHero();
          if (!armed && (combat.fight.index>=0 || combat.spiritCasterPose()))
            throw Error('Casting or striking with a walking frame '+[action,appearance,skin,direction,reduced]);
          const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let opaque = 0;
          for (let i=3; i<pixels.length; i+=4) if (pixels[i] >= 220) opaque++;
          if (opaque < 1000 || hero.direction !== direction)
            throw Error([action,appearance,skin,direction,reduced,opaque,hero.direction].join(' '));
          count++;
        }
      }
      // Run the full effect passes separately from the sprite assertions.
      if(direction===1) {
        for (const reduced of [true,false]) {
          reducedEffects.matches=reduced;
          const project=(x,y,z=0)=>[x,y-z];
          combat.drawSpiritEffects(ctx,project,'back');
          view.drawDashGhosts();
          view.drawAfterimages();
          view.drawHero();
          combat.drawSpiritEffects(ctx,project,'front');
        }
      }
      reducedEffects.matches = false;
    }
    step(5);
    sample('walk');
    combat.requestJump();
    step(13);
    if (!(hero.jumpHeight>0)) throw Error('Missed jump');
    sample('jump');
    step(26);
    combat.requestDash();
    step(6);
    if (!combat.dash.active) throw Error('Missed dash');
    sample('dash');
    step(36);
    // Attack a locked target while stepping in the opposite direction.
    heading = directionFromVector(-directions[direction].x,-directions[direction].y);
    for (const _ of techniques) combat.attack();
    for (const [index,technique] of techniques.entries()) {
      for (let i=0; i<45 && (combat.fight.index!==index || combat.fight.age<technique.strike); i++) step(1);
      if (combat.fight.index!==index || combat.fight.age<technique.strike || !hero.stride || hero.moveDirection!==heading)
        throw Error('Missing moving strike '+technique.id);
      sample(technique.id);
    }
    heading = direction;
    step(40);
    for (const [method,frames] of [['castSwordLunge',9],['castMoonSword',14],['castHeavenSword',11],
         ['castHeavenBlade',20],['castFlyingSword',36],['castGoldenWolf',21],['castSwordDomain',31],
         ['castGuardianSword',8],['castSwordGuard',5]]) {
      if (!combat[method]()) throw Error('Rejected '+method);
      step(frames);
      if (method==='castSwordLunge') {
        if (!combat.dash.swordLunge) throw Error('Missed lunge');
      } else {
        if (!combat.spiritCasterPose()) throw Error('Missing gesture '+method);
        if (method!=='castSwordDomain' && !hero.stride) throw Error('Standing still '+method);
      }
      sample(method);
      step(132);
    }
  }
  // Interpolate two server samples while the remote actor backs away
  // from the target. Both a moving stride and an armed pose must survive.
  const {createRemoteRenderer,presence}=await import('/src/net/presence.js');
  const {createPresenceTimeline}=await import('/src/net/presence-timeline.js');
  const {castPoseDuration}=await import('/src/skills/sword-poses.js');
  const reducedEffects={matches:false};
  const others=createRemoteRenderer(ctx,atlases,{reducedEffects},.225);
  let checked=0;
  for(const [appearance,skin] of looks){
    for(const action of Object.keys(castPoseDuration)){
      for(const reduced of [false,true]){
        reducedEffects.matches=reduced;
        const state={id:42,x:40,y:106,appearance,skin,d:1,h:150,mh:150,sc:[action,1,.08]};
        const timeline=createPresenceTimeline();
        timeline.push(state,now-70,now-70);
        timeline.push({...state,x:36,sc:[action,1,.146]},now-4,now-4);
        presence.remotes().set(42,{timeline,shown:{x:40,y:106},state});
        const time=now+50;
        others.update(1/60,time);
        const actor=others.actor(42);
        if(!actor.stride || actor.direction!==1 || actor.moveDirection!==-1) throw Error('lost movement');
        armed=false;
        ctx.setTransform(3,0,0,3,0,0);
        ctx.clearRect(0,0,96,120);
        others.draw(()=>true);
        if(!armed) throw Error('remote pose missing '+[appearance,skin,action,reduced]);
        checked++;
        now+=100;
      }
    }
  }
  presence.remotes().delete(42);
  return {count,checked};
}"""


def run():
    handler = partial(QuietHandler, directory=ROOT)
    with BrowserTestServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
        try:
            desktop = browser.new_page(viewport={'width': 1280, 'height': 720})
            mobile = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            failures = []
            for page in (desktop, mobile):
                page.on('pageerror', lambda error: failures.append(str(error)))
                page.add_init_script(f'({OBSERVE_CANVAS})()')
            desktop.goto(url + 'README.md')
            checks = desktop.evaluate(CHECK_SPRITES)
            count = checks['count']
            assert count == 1200 and checks['checked'] == 80, checks
            print(f"{checks['checked']} remote movement and casting samples.")
            print(f'{count} samples across 5 appearances, 8 directions and both effect modes.')
            desktop.add_init_script("""localStorage.setItem('luyen-kiem:skills:v1:thanh-van',
                JSON.stringify({learned:['ngu-kiem-phi-hong'],slots:[null,'ngu-kiem-phi-hong']}));""")
            desktop.goto(url + '#khe-truc')
            ready(desktop, 'khe-truc')
            expect(desktop.locator('#map-transition')).to_be_hidden(timeout=15000)
            desktop.keyboard.down('KeyD')
            try:
                for _ in range(3):
                    desktop.keyboard.press('KeyJ')
                combo = desktop.locator('#combo-count')
                expect(combo).to_have_text('3/3')
                expect(combo).to_be_hidden()
                desktop.keyboard.press('Digit2')
                expect(desktop.locator('[data-cast-slot="2"] .hud-skill-timer')).to_be_visible()
            finally:
                desktop.keyboard.up('KeyD')
            desktop.close()
            touch(mobile, url)
            mobile.set_viewport_size({'width': 844, 'height': 390})
            mobile.reload()
            ready(mobile, 'khe-truc')
            mobile_landscape_joystick(mobile)
            assert not failures, failures
            print('Desktop combo and skill, portrait touch, landscape joystick plus attack passed.')
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    run()
