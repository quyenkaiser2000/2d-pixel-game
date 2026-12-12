import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {swordHitDisplacement} from '../src/characters/hit-poses.js';
import {cameraRecoil,recoilActor,showDodge,swordKick} from '../src/effects/sword-response.js';
import {createSwordMotes} from '../src/effects/sword-motes.js';
import {createCombat} from '../src/skills/combat.js';

function rig(roll=1) {
  const input={axes:()=>({x:0,y:0})};
  const post={type:'target',x:164,y:102,recoil:0};
  const world={canWalk:()=>true,leavesFootprint:()=>false,trainingPosts:[post],mapWidth:2000,mapHeight:2000};
  const actor=createSwordsman([100,102],world.canWalk,world.leavesFootprint,input);
  const {hero}=actor;
  hero.direction=1;
  const accents=[];
  const effects={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},
    reducedEffects:{matches:false},accent:(...args)=>accents.push(args)};
  const combat=createCombat(actor,world,input,effects,{showStatus(){}},{rollTrainingCritical:()=>roll});
  return {post,combat,hero,effects,accents};
}

test('Dấu chí mạng chỉ hiện khi chính đòn trúng cọc được tính chí mạng',()=>{
  for (const roll of [0,1]) {
    const {post,combat,accents}=rig(roll);
    combat.attack();
    for (let i=0;i<12;i++) combat.update(1/60);
    assert.equal(post.damageLabels[0].critical,roll===0);
    assert.deepEqual(accents,roll===0 ? [[156,102,30,1,'critical']] : []);
  }
});

test('Vỡ hộ thể lóe bên trúng đòn và chỉ rung camera của người đỡ',()=>{
  const {combat,hero,effects,accents}=rig();
  const source={x:150,y:102};
  combat.guardBroken({...hero},source);
  assert.equal(effects.impact.force,0);
  hero.jumpHeight=9;
  combat.guardBroken(hero,source);
  assert.deepEqual(accents,[[112,102,21,-1,'guard'],[112,102,30,-1,'guard']]);
  assert.ok(cameraRecoil(effects).x<0);
});

test('Né sát nhịp dùng thời điểm va chạm trên cùng đồng hồ, loại trừ Phá Phong',()=>{
  const {hero,effects,accents}=rig();
  const dash={arenaStart:10000,localStart:700,direction:-2};
  for (const [time,local,kind] of [[9999,false,'dodge'],[10000,false,'perfect'],[10080,false,'perfect'],
    [10081,false,'dodge'],[750,true,'perfect'],[750,false,'dodge'],[undefined,false,'dodge']]) {
    showDodge(hero,dash,effects,time,local);
    assert.deepEqual(accents.pop(),[100,102,15,-2,kind]);
  }
  dash.swordLunge=true;
  assert.equal(showDodge(hero,dash,effects,10010),false);
});

test('Không kéo lệch tọa độ, thay tư thế ngã hay thêm phản hồi cho hệ khác',()=>{
  const {hero,effects,accents}=rig();
  const source={x:50,y:102};
  assert.equal(recoilActor(hero,source,500),1);
  const hit=hero.pvpReaction;
  assert.equal(swordHitDisplacement(hit,0,135),0);
  assert.ok(swordHitDisplacement(hit,42,93)>0);
  assert.equal(swordHitDisplacement(hit,135,0),0);
  assert.deepEqual([hero.x,hero.y],[100,102]);
  hit.down=true;
  recoilActor(hero,source,555);
  assert.equal(hero.pvpReaction,hit);
  for (const stance of ['bodyStance','talismanStance']) {
    const other={...hero,[stance]:true,pvpReaction:undefined};
    recoilActor(other,source,700);
    showDodge(other,{arenaStart:650},effects,700);
    assert.equal(other.pvpReaction,undefined);
    assert.deepEqual(accents,[]);
  }
});

test('Camera theo trục đòn, giới hạn 5 pixel, không khởi động lại vì xung yếu',()=>{
  const effects={impact:{},reducedEffects:{matches:false}};
  swordKick(effects,'heaven-blade',3);
  const recoil=cameraRecoil(effects,4);
  assert.ok(Math.abs(Math.hypot(recoil.x,recoil.y)*4-5)<1e-8);
  assert.equal(recoil.x,recoil.y);
  effects.impact.age=.02;
  swordKick(effects,'flying-sword',-1);
  assert.equal(effects.impact.age,.02);
  assert.equal(effects.impact.direction,3);
  effects.impact.age=effects.impact.life/2;
  assert.ok(cameraRecoil(effects).x<0);
  effects.reducedEffects.matches=true;
  assert.equal(cameraRecoil(effects).x,0);
  effects.reducedEffects.matches=false;
  effects.impact.age=effects.impact.life;
  assert.equal(cameraRecoil(effects).x,0);
  effects.impact={age:.01,life:.1,force:2,direction:1};
  const x=Math.sin(.01*46)*2*(1-.01/.1)**2;
  assert.deepEqual(cameraRecoil(effects,1,'desert'),{x,y:x*.45});
});

test('Chém hụt giữ nguyên phản lực đang mạnh và đánh bằng hệ khác vẫn dùng camera cũ',()=>{
  const {post,effects,combat}=rig();
  post.x=1500;
  swordKick(effects,'heaven-blade',-2);
  effects.impact.age=.02;
  const existing={...effects.impact};
  combat.attack();
  for (let i=0;i<12;i++) combat.update(1/60);
  assert.deepEqual(effects.impact,existing);
  for (const stance of ['bodyStance','talismanStance']) {
    const other=rig(0);
    other.hero[stance]=true;
    other.combat.attack();
    for (let i=0;i<12;i++) other.combat.update(1/60);
    assert.equal(other.effects.impact.sword,false);
    assert.equal(other.effects.impact.force,1);
    assert.deepEqual(other.accents,[]);
  }
});

test('Dấu trúng, đỡ và né bám cao độ mặt đất, rõ từng pixel rồi tắt ở cả hai chế độ',()=>{
  for (const matches of [true,false]) {
    const colors=new Set();
    const ctx={globalAlpha:.7,fillRect(x,y,w,h) {
      assert.ok([x,y,w,h].every(Number.isInteger));
      assert.ok(Math.abs(y-63)<18);
      colors.add(this.fillStyle);
    }};
    const fx=createSwordMotes(ctx,()=>.5,{matches},()=>7);
    const palettes=new Set();
    for (const kind of ['critical','guard','perfect','dodge']) {
      fx.accent(100,100,30,1,kind);
      fx.drawCombatMotes();
      assert.ok(colors.size>=2);
      palettes.add([...colors].join(','));
      assert.equal(ctx.globalAlpha,.7);
      colors.clear();
      fx.updateMotes(.25);
      fx.drawCombatMotes();
      assert.equal(colors.size,0);
    }
    assert.equal(palettes.size,4);
    fx.burst(100,100,30,1,6,false);
    fx.drawCombatMotes();
    assert.ok(colors.has('#fff7ce'));
  }
});
