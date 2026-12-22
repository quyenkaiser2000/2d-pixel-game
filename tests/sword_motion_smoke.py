"""Run with BROWSER_EXECUTABLE=/path/to/chromium python tests/sword_motion_smoke.py."""

import os
from costume_observer import TRACK_FRAMES
from functools import partial
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from browser_smoke import (ROOT, BrowserTestServer, QuietHandler, OBSERVE_CANVAS,
                           mobile_landscape_joystick, ready, touch)


# Use the production simulation and sprite renderer, advancing one deterministic
# step at a time so a slow machine cannot skip the contact frame under test.
CHECK_SPRITES = """async () => {
  const {loadAtlases} = await import('/src/engine/assets.js');
  const {swordsmanFiles,costumeArtFiles} = await import('/src/characters/atlas.js');
  const {createSwordsman} = await import('/src/characters/swordsman.js');
  const {createSwordsmanRenderer} = await import('/src/characters/render-swordsman.js');
  const {directions, directionFromVector} = await import('/src/characters/directions.js');
  const {createCombat} = await import('/src/skills/combat.js');
  const {techniques} = await import('/src/skills/sword-combo.js');
  const {createSwordEffects} = await import('/src/effects/sword-environment.js');
  let now = 0;
  performance.now = ()=>now;
  const atlases = await loadAtlases({...swordsmanFiles,...costumeArtFiles});
  const canvas = document.createElement('canvas');
  canvas.width = 288;
  canvas.height = 360;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingEnabled = false;
  let armed = false, contactRow, artDraws=0;
  const draw = ctx.drawImage.bind(ctx);
  ctx.drawImage = (image,...args)=>{
    if (image===atlases.swordArtAtlas || image===atlases.swordImpactAtlas) {
      const [u,v,w,h]=args;
      if (ctx.imageSmoothingEnabled || args.length!==8 || !args.every(Number.isFinite) ||
          u<0 || v<0 || u+w>image.naturalWidth || v+h>image.naturalHeight)
        throw Error('Invalid sword texture region '+args);
      artDraws++;
    }
    const [source,rect]=sourceFrame(image,args);
    const atlas = source.dataset?.atlas ?? source.src ?? '';
    if (atlas.includes('chem') || atlas.includes('fight-288') || atlas==='sword-side' || atlas==='sword-vertical') {
      if (ctx.imageSmoothingEnabled) throw Error('Blurred attack '+atlas);
      if ((source === atlases.azureAttack || source === atlases.heroineBambooAttack)
          && rect[0] > 0 && rect[0] < 4*rect[2]) contactRow = 3*rect[1]/rect[3]+rect[0]/rect[2]-1;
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
          contactRow = undefined;
          view.drawHero();
          if (action==='xuyen-tuyet' && (skin==='lam-phong' || skin==='truc-anh')) {
            // Each heading now has its own thrust in the third contact column.
            const expected = {2:2,3:5,'-4':5,1:8,'-1':8,4:11,'-3':11,'-2':14};
            if (contactRow !== expected[direction])
              throw Error('Wrong thrust direction '+[skin,direction,reduced,contactRow]);
          }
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
          artDraws=0;
          combat.drawSwordGround(ctx,project);
          combat.drawSpiritEffects(ctx,project,'back');
          view.drawDashGhosts();
          view.drawAfterimages();
          view.drawHero();
          combat.drawSpiritEffects(ctx,project,'front');
          if (['myriad-swords','rift-slash','star-vortex'].includes(action) && !artDraws)
            throw Error('Missing sword effects '+action);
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
         ['castHeavenBlade',20],['castFlyingSword',36],['castSwordSweep',21],['castSwordDomain',31],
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
    for (const [action,frames] of [['myriad-swords',72],['rift-slash',9],['star-vortex',18]]) {
      const axis=directions[direction];
      const point={x:hero.x+axis.x*90,y:hero.y+axis.y*90};
      if (!combat.castSwordArt(action,combat.previewSwordAim(action,point,1))) throw Error('Rejected '+action);
      step(frames);
      if (combat.spiritCasterPose()?.action!==action) throw Error('Missing gesture '+action);
      sample(action);
      if(direction===1) {
        const skill = (await import('/src/skills/sword-arts.js')).swordArts[action];
        const at = Math.ceil(60*(skill.effect.impactAt+.08));
        step(at-frames);
        // Independently check the finisher, after brief casting poses have ended.
        artDraws=0;
        combat.drawSpiritEffects(ctx,(x,y,z=0)=>[x,y-z],'front');
        if(!artDraws) throw Error('Missing impact '+action);
        step(160-at+frames);
      } else step(160);
    }
  }
  // Interpolate two server samples while the remote actor backs away
  // from the target. Both a moving stride and an armed pose must survive.
  const {createRemoteRenderer,presence}=await import('/src/net/presence.js');
  const {createPresenceTimeline}=await import('/src/net/presence-timeline.js');
  const {castPoseDuration,swordCastPose}=await import('/src/skills/sword-poses.js');
  const {phaPhongKiemEffect}=await import('/src/skills/pha-phong-kiem.js');
  // A timeline can advance while a renderer is stuck on one cel. Check the
  // actual pixels of the torso and legs at a fixed ground anchor, with no
  // walking, hair, particles, travel or camera movement to mask a frozen pose.
  let sequences=0, minimum=16;
  for (const [appearance,skin] of looks) {
    const {hero}=createSwordsman([0,0],world.canWalk,world.leavesFootprint,{axes:()=>directions[1]});
    Object.assign(hero.player,{appearance,skin});
    hero.direction=1;
    const fight={index:-1,direction:1},dash={active:false,direction:1};
    let casting;
    const view=createSwordsmanRenderer(ctx,atlases,hero,
      {fight,dash,dashDuration:.225,spiritCasterPose:()=>casting},
      {reducedEffects:{matches:true}},{drawSpirit:false,drawShadow(){}});
    const tracks={...castPoseDuration,jump:1,dash:.225,lunge:phaPhongKiemEffect.duration,
      ...Object.fromEntries(techniques.map(t=>[t.id,t.end]))};
    for (const [name,duration] of Object.entries(tracks)) {
      const samples=new Set();
      for (let i=0;i<16;i++) {
        const age=duration*i/16;
        hero.jumpProgress=name==='jump' ? age : undefined;
        Object.assign(dash,{active:name==='dash'||name==='lunge',swordLunge:name==='lunge',age});
        Object.assign(fight,{index:techniques.findIndex(t=>t.id===name),age});
        casting=swordCastPose(name,age,1);
        ctx.setTransform(3,0,0,3,144,250);
        ctx.clearRect(-48,-84,96,124);
        view.drawHero();
        // Follow the feet while the caster floats above the ground anchor.
        const pixels=ctx.getImageData(114,145-Math.round((casting?.height??0)*3),60,105).data;
        let hash=0;
        for (const value of pixels) hash=(Math.imul(hash,31)+value)|0;
        samples.add(hash);
      }
      if (samples.size<8) throw Error('Frozen poses '+[appearance,skin,name,samples.size]);
      minimum=Math.min(minimum,samples.size);
      sequences++;
    }
  }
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
  return {count,checked,sequences,minimum};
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
            desktop.evaluate(TRACK_FRAMES)
            checks = desktop.evaluate(CHECK_SPRITES)
            count = checks['count']
            assert count == 1440 and checks['checked'] == 110, checks
            assert checks['sequences'] == 85, checks
            print(f"{checks['sequences']} sequences, at least {checks['minimum']}/16 distinct body frames.")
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
