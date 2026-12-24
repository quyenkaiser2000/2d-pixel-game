import test from 'node:test';
import assert from 'node:assert/strict';
import {createDuel} from './duel.js';
import {createMotion} from './motion.js';
import {pick} from './actor.js';
import {bladePoint} from './sword-poses.js';
import {scale} from './character.js';
import {soleData} from './sole-data.js';
import {directions} from './locomotion.js';
import {createSectWalkability} from '../../src/maps/tong-mon/map.js';
import {safeMaps,comboKnockdownMs} from '../../src/net/pvp-rules.js';
import {dashStaminaCost} from '../../src/skills/combat-stats.js';
import {spells,spellKeys} from './cultivator.js';
import {swordDomainEffect} from '../../src/skills/sword-domain.js';
import {domainGrade,domainRank} from '../../src/skills/tuyet-hoc.js';

const walk=createSectWalkability();

test('Boot stays on the same world point through all three contacts, even on misses and wall slides',()=>{
  for(const fps of [24,60,144])for(const [dir,[,,dx,dy]] of directions.entries()){
    for(const mode of ['run','auto','wall']){
      const hero={x:0,y:0};
      const m=createMotion(hero,(x,y)=>mode!=='wall'||Math.abs(x)<12&&Math.abs(y)<16);
      const len=Math.hypot(dx,dy);
      m.setMove(dx,dy);
      if(mode==='auto')m.setMove(0,0);
      if(mode!=='wall')m.setTarget(65*dx/len,65*dy/len);
      else m.target.enabled=false;
      m.trigger('attack');m.holdAttack(true);
      const footfalls=new Map();
      for(let i=0;i<fps;i++){
        const s=m.update(1/fps);
        if(!s.technique)continue;
        const contact=s.age-s.technique.strike;
        if(contact<0||contact>[.050,.052,.079][s.index])continue;
        const pose=pick(s,i/fps);
        const sole=soleData[dir][pose.cel.slot];
        const [u,v]=bladePoint(pose,sole);
        const x=hero.x+pose.x*scale+u,y=hero.y+pose.y*scale+v;
        const foot=footfalls.get(s.index)??{x,y,frames:0};
        assert.ok(Math.hypot(x-foot.x,y-foot.y)<1e-6);
        foot.frames++;footfalls.set(s.index,foot);
      }
      assert.equal(footfalls.size,3);
      if(fps>=60)for(const f of footfalls.values())assert.ok(f.frames>=2);
      if(mode==='wall')assert.equal(m.target.misses,3);
    }
  }
});

test('A dash must leave the lane to evade, even near a wall',()=>{
  for(const kind of ['side','along','blocked']){
    const d=createDuel({},(x,y)=>kind!=='blocked'||y<1327,{auto:false});
    const {player:a,npc:b}=d;
    b.brain=()=>{};
    b.hero.x=a.hero.x+85;
    a.motion.trigger('attack');d.update(.10);
    b.motion.setMove(...(kind==='along'?[-1,0]:[0,1]));
    assert.ok(b.motion.trigger('dash'));
    d.update(.05);
    assert.equal(b.hero.stamina,100-dashStaminaCost);
    assert.equal(b.dodges,kind==='side'?1:0);
    assert.equal(b.hero.hp,kind==='side'?100:97);
    assert.ok(!b.motion.trigger('dash'));
  }
});

test('Real arena walkability, repeatable AI, successful evasion, riposte and uninterrupted combo',()=>{
  assert.ok(safeMaps.has('tong-mon'));
  let reference;
  for(const fps of [30,60,144]){
    const d=createDuel({},walk);
    for(let i=0;i<fps*22;i++){
      d.update(1/fps);
      for(const {hero} of [d.player,d.npc]){
        assert.ok(walk(hero.x,hero.y));
        assert.ok(hero.stamina>=0&&hero.stamina<=hero.player.stats.maxStamina);
      }
    }
    assert.ok(d.over);
    assert.equal(d.events.at(-1).type,'ko');
    assert.ok(d.npc.counters>=1&&d.npc.dodges>=d.npc.counters);
    assert.ok(d.player.hits>0&&d.npc.hits>0);
    assert.ok(d.events.some(e=>e.type==='down'&&e.who===d.npc.name));
    assert.ok(d.events.some(e=>e.type==='down'&&e.who===d.player.name));
    for(const f of [d.player,d.npc]){
      const own=d.events.filter(e=>e.who===f.name);
      for(const e of own.filter(e=>e.type==='counter')){
        assert.ok(own.some(a=>a.type==='dodge'&&e.time>a.time&&e.time-a.time<=.92));
        assert.ok(e.amount>0);
      }
    }
    if(reference)assert.deepEqual(d.events,reference);
    reference=d.events;
  }
});

test('Taking over preserves both positions, enemy health, dash cost and cooldown',()=>{
  const d=createDuel({},walk);
  d.update(2.15);
  const snapshot=()=>[d.time,...[d.player,d.npc].flatMap(({hero,motion})=>
    [hero.x,hero.y,hero.hp,hero.stamina,motion.state.dashCooldown])];
  const before=snapshot();
  d.takeControl();
  assert.deepEqual(snapshot(),before);
  assert.equal(d.auto,false);
  const hits=d.npc.hits;
  d.update(4);
  assert.ok(d.npc.hits>hits);
});

test('Knockdown cancels a queued attack for 400 ms of simulation time and allows recovery dash',()=>{
  const m=createMotion({x:0,y:0});
  m.trigger('attack');m.trigger('attack');
  m.knockdown(comboKnockdownMs/1000);
  m.update(.2);
  assert.equal(m.trigger('attack'),false);
  // The combat controller consumes early dash presses without saving them.
  m.trigger('dash');
  m.update(.21);
  assert.equal(m.state.action,'idle');
  m.knockdown(comboKnockdownMs/1000);
  m.update(.2);
  m.update(.14);
  assert.ok(m.trigger('dash'));
  m.update(.05);
  assert.equal(m.state.action,'idle');
  m.update(.025);
  assert.equal(m.state.action,'dash');
  assert.equal(m.target.hits,0);
});

test('A manually cast Phá Phong Kiếm hits a live opponent only once and spends qi',()=>{
  const d=createDuel({},walk,{auto:false});
  d.npc.brain=()=>{};
  d.npc.hero.x=d.player.hero.x+72;
  const qi=d.player.hero.qi;
  assert.ok(d.player.motion.trigger('skill'));
  d.update(.42);
  assert.equal(d.player.hits,1);
  assert.ok(d.npc.hero.hp<100&&d.player.hero.qi<qi);
  assert.equal(d.player.motion.trigger('skill'),false);
});

function trainingPair(){
  const d=createDuel({},walk,{auto:false,skills:true});
  d.npc.brain=()=>{};
  d.npc.hero.x=d.player.hero.x+69;
  d.update(1/120);
  return d;
}

test('Both eight-slot loadouts consume their own qi and use real cooldowns',()=>{
  for(const action of [...spellKeys,'heaven-sword','sword-lunge']){
    const d=trainingPair();
    const f=action==='heaven-sword'?d.npc:d.player;
    const {motion:m,hero:h}=f;
    const {qiCost,cooldown}=spells.get(action);
    assert.equal(h.player.tier.id,'truc-co-1');
    assert.ok(m.trigger(action));
    assert.equal(h.qi,h.player.stats.maxQi-qiCost);
    assert.equal(m.arts.remaining(action),cooldown);
    assert.ok(!m.trigger(action));
    d.update(.25);
    assert.ok(Math.abs(m.arts.remaining(action)-cooldown+.25)<1e-7);
  }
  const {player:{motion:m,hero}}=trainingPair();
  assert.equal(m.trigger('heaven-sword'),false);
  hero.qi=2;
  assert.equal(m.trigger('myriad-swords'),false);
  assert.equal(m.arts.remaining('myriad-swords'),0);
});

test('Guard absorbs all waves from one cast, without absorbing a basic cut or another spell',()=>{
  const d=trainingPair(),{player:a,npc:b}=d;
  assert.ok(b.motion.trigger('sword-guard'));
  assert.ok(a.motion.trigger('attack'));
  d.update(.42);
  const hp=b.hero.hp;
  assert.ok(hp<b.hero.player.stats.maxHp);
  assert.ok(a.motion.trigger('myriad-swords'));
  d.update(3.4);
  assert.equal(b.hero.hp,hp);
  assert.equal(b.blocks,1);
  assert.equal(a.spellHits,0);
  assert.ok(a.motion.trigger('moon-sword'));
  d.update(2);
  assert.ok(b.hero.hp<hp);
});

test('First domain pulse stuns and slows by its grade, and a well-timed dash evades only control',()=>{
  for(const dash of [false,true]){
    const d=trainingPair(),{player:a,npc:b}=d;
    // Both sparring masters hold the middle grade.
    const {stunSeconds}=domainGrade(domainRank(a.hero.player));
    assert.equal(stunSeconds,1);
    a.motion.trigger('sword-domain');
    d.update(.68);
    if(dash){
      b.motion.setMove(0,1);
      assert.ok(b.motion.trigger('dash'));
    }
    d.update(.12);
    assert.equal(a.spellHits,1);
    assert.ok(b.hero.hp<b.hero.player.stats.maxHp);
    assert.equal(!!b.down,!dash);
    // Stand still after the dash, so every later pulse still lands.
    b.motion.setMove(0,0);
    if(!dash)assert.equal(b.duration,stunSeconds);
    d.update(stunSeconds+.05);
    assert.equal(b.down,0);
    assert.equal(b.hero.speedScale,dash?1:1-swordDomainEffect.slowFraction);
    d.update(swordDomainEffect.slowSeconds);
    assert.equal(a.spellHits,11);
    assert.equal(b.hero.speedScale,1);
  }
});

test('Phá Phong Kiếm uses a single PvP sweep and projectiles can miss a moving target',()=>{
  const d=trainingPair(),{player:a,npc:b}=d;
  assert.ok(a.motion.trigger('skill'));
  d.update(.48);
  assert.equal(a.spellHits,1);
  assert.equal(a.hits,0);
  assert.ok(b.motion.trigger('heaven-sword'));
  a.motion.setMove(0,-1);
  d.update(1.15);
  assert.equal(b.spellHits,0);
});

test('Masters use every equipped technique, can both block and land spells, and finish at the same tick',()=>{
  let reference;
  for(const fps of [30,60,144]){
    const d=createDuel({},walk,{skills:true});
    for(let i=0;i<fps*45&&!d.over;i++){
      d.update(1/fps);
      for(const f of [d.player,d.npc]){
        assert.ok(f.hero.qi>=0&&f.hero.qi<=f.hero.player.stats.maxQi);
        assert.ok(walk(f.hero.x,f.hero.y));
      }
    }
    assert.ok(d.over);
    for(const f of [d.player,d.npc]){
      const cast=d.events.filter(e=>e.type==='cast'&&e.who===f.name);
      assert.equal(new Set(cast.map(e=>e.action)).size,7);
      assert.ok(f.spellHits&&f.blocks&&f.hits);
    }
    if(reference)assert.deepEqual(d.events,reference);
    reference=d.events;
    const n=d.events.length;
    d.update(3);
    assert.equal(d.events.length,n);
  }
});
