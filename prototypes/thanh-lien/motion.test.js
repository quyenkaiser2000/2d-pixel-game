import test from 'node:test';
import assert from 'node:assert/strict';
import {createMotion} from './motion.js';
import {techniques,standingHeight,scale} from './character.js';
import {phaPhongKiemEffect as thrust} from '../../src/skills/pha-phong-kiem.js';
import {startSparring,order} from './sparring.js';
import {combatFrames} from './sword-poses.js';
import {pick} from './actor.js';
import {directions,heading} from './locomotion.js';
import {tour,tourStart} from './tour.js';
import {depth,stepLength,runSpeed} from './stride.js';
import {createSectWalkability} from '../../src/maps/tong-mon/map.js';

test('The 1.5× idle cel stays rooted and the two stride contacts touch the ground',()=>{
  const m=createMotion({x:0,y:0});
  assert.ok(Math.abs(standingHeight-68.103)<1e-6);
  const restFrames=new Set(),runFrames=new Set();
  const key=c=>[c.id,c.x,c.y].join('/');
  for(const [d,[,,dx,dy]] of directions.entries()){
    m.setMove(dx,dy);m.setMove(0,0);
    assert.equal(m.state.heading,d);
    const {cel}=pick(m.state,0);
    const height=[470,471,471,472,471,467,466,467][d];
    assert.ok(Math.abs(cel.k*height*scale-standingHeight)<1e-6);
    restFrames.add(key(cel));
    const state={...m.state,age:1,action:'run',pace:1};
    for(let i=0;i<120;i++){
      const {y,cel,face}=pick({...state,phase:i/120},0);
      assert.equal(face,1);
      runFrames.add(key(cel));
      assert.ok(y<=0);
      if(i===30||i===90)assert.equal(Math.abs(y),0);
    }
  }
  assert.equal(restFrames.size,8);
  assert.equal(runFrames.size,64);
});

test('Small changes at a sector boundary do not flip the actor back and forth',()=>{
  assert.equal(heading(1,.43,0),0);
  assert.equal(heading(1,.41,1),1);
  assert.equal(heading(1,.6,0),1);
  assert.equal(heading(1,-.7,0),7);
});

test('Both circuits clear the actual Tông Môn obstacles and finish at the start',()=>{
  const canWalk=createSectWalkability();
  const hero={...tourStart};
  const m=createMotion(hero,(x,y)=>{assert.ok(canWalk(x,y));return true});
  const standing=new Set(),running=new Set();
  let index=0;
  for(let i=0;i<1920;i++){
    if(tour[index]?.[0]<=i/120){
      const value=tour[index++][1];
      if(Array.isArray(value))m.setMove(...value);
    }
    const s=m.update(1/120);
    (s.action==='run'?running:standing).add(s.heading);
  }
  assert.equal(standing.size,8);
  assert.equal(running.size,8);
  assert.ok(Math.hypot(hero.x-tourStart.x,hero.y-tourStart.y)<.4);
});

test('Projected distance keeps the foot rhythm consistent in all directions',()=>{
  const phases=[[1,0],[0,-1],[1,1]].map(([dx,dy])=>{
    const m=createMotion({x:0,y:0});
    m.setMove(dx,dy);
    return m.update(1.35).phase;
  });
  for(const p of phases)assert.ok(Math.abs(p-phases[0])<1e-6);
});

test('The support sole stays on one tile through both cels, with 50 ground units between steps',()=>{
  for(const fps of [24,60,144])for(const [dir,[,,dx,dy]] of directions.entries()){
    const hero={x:100,y:100},m=createMotion(hero);
    m.setMove(dx,dy);
    const forward=Math.hypot(dx,dy);
    const landings=[];
    let contact;
    for(let i=0;i<fps*3;i++){
      const pose=pick(m.update(1/fps),i/fps);
      if(!pose.foot){contact=null;continue}
      const {foot,boot}=pose;
      assert.equal(foot.dir,dir);
      const x=hero.x+foot.x,y=hero.y+foot.y;
      if(!contact){
        contact={x,y,boot,half:foot.half,poses:new Set()};
        landings.push(contact);
      }
      contact.poses.add(pose.cel);
      assert.equal(boot,contact.boot);
      assert.ok(Math.hypot(x-contact.x,y-contact.y)<1e-7);
    }
    assert.ok(landings.length>=8);
    for(let i=1;i<landings.length;i++){
      const p=landings[i-1],q=landings[i];
      const distance=((q.x-p.x)*dx+(q.y-p.y)*dy/depth)/forward;
      assert.notEqual(q.half,p.half);
      assert.ok(Math.abs(distance-50)<1e-7);
      if(fps>=60&&i>1)assert.equal(p.poses.size,2);
    }
    const length=Math.hypot(hero.x-100,(hero.y-100)/depth);
    assert.ok(Math.abs(length-136.5*(3-.032))<1e-6);
  }
  assert.ok(Math.abs(stepLength-50)<1e-7);
  assert.equal(runSpeed.y,102);
});

test('A light joystick still alternates feet and a wall stops or redirects the gait',()=>{
  const hero={x:0,y:0},m=createMotion(hero,x=>x<100);
  m.setMove(.2,0);
  const feet=new Set();
  for(let i=0;i<180;i++){
    const {foot}=pick(m.update(1/60),i/60);
    if(foot)feet.add(foot.half);
  }
  assert.equal(feet.size,2);
  m.setMove(1,0);
  m.update(.5);
  const phase=m.state.phase;
  m.update(.5);
  assert.equal(m.state.phase,phase);
  assert.equal(m.state.action,'idle');
  assert.equal(m.state.support,null);
  m.setMove(1,-1);
  m.update(.3);
  assert.equal(pick(m.state,0).dir,6);
  const contact=m.state.support;
  m.trigger('attack');
  assert.equal(m.state.support,contact);
});

test('Stationary auto step and PvP tolerance do not depend on sprite scale',()=>{
  for(const [pvp,x,y,hits] of [[false,95,30,1],[false,96,0,0],[true,99,34,1],[true,100,0,0],[true,80,35,0]]){
    const hero={x:0,y:0},m=createMotion(hero);
    m.target.pvp=pvp;
    m.setTarget(x+9*.62,y);
    m.trigger('attack');
    m.update(techniques[0].strike);
    assert.equal(m.target.hits,hits);
    assert.ok(Math.abs(hero.x-9*.62)<1e-6);
    assert.equal(m.target.damage,hits*(pvp?3:4));
  }
});

test('Phá Phong Kiếm uses actual windup, travel, qi and cooldown. Dash uses stamina',()=>{
  const hero={x:0,y:0},m=createMotion(hero);
  assert.ok(m.trigger('skill'));
  m.update(thrust.windup);
  assert.ok(hero.x<1e-6);
  m.update(thrust.duration-thrust.windup);
  assert.ok(Math.abs(hero.x-thrust.distance)<1e-6);
  assert.equal(m.state.action,'idle');
  assert.equal(hero.qi,54);
  assert.equal(m.trigger('skill'),false);
  assert.ok(m.trigger('dash'));
  assert.equal(hero.stamina,80);
  m.update(.23);
  assert.equal(m.trigger('dash'),false);
  m.update(3.46);
  assert.ok(m.trigger('skill'));
});

test('Held steering carries the gait through every hit without an idle or ready frame',()=>{
  for(const [dir,[,,dx,dy]] of directions.entries()){
    const hero={x:0,y:0},m=createMotion(hero);
    m.setMove(dx,dy);
    m.update(.51);
    const r=Math.hypot(dx,dy);
    m.setTarget(hero.x+90*dx/r,hero.y+90*dy/r);
    const phase=m.state.phase;
    assert.ok(m.trigger('attack'));
    m.holdAttack(true);
    assert.equal(m.state.phase,phase);
    let p=phase;
    const hitAt=[],seen=[];
    for(let i=1;i<=1100;i++){
      const {x,y}=hero;
      const s=m.update(.001);
      const delta=Math.hypot(hero.x-x,(hero.y-y)/depth);
      assert.ok(delta>0);
      assert.ok(Math.abs(s.phase-(p+delta/100)%1)<1e-7);
      p=s.phase;
      if(m.target.hits>hitAt.length)hitAt.push(i);
      if(s.index>=0)seen[s.index]=true;
      assert.notEqual(s.action,'idle');
      if(i>=990){
        const pose=pick(s,i/1000);
        assert.equal(pose.dir,dir);
        assert.ok(!pose.cel.soles);
      }
    }
    assert.deepEqual(seen,[true,true,true]);
    assert.deepEqual(hitAt,[135,422,769]);
    assert.equal(m.state.action,'run');
    assert.equal(m.target.downs,1);
    assert.equal(m.target.damage,13);
    assert.equal(hero.qi,60);
    assert.equal(hero.stamina,100);
  }
});

test('Impact holds only the drawing. Movement and release timing match misses at variable frame rates',()=>{
  let seed=9874;
  for(const fps of [20,24,30,60,75,90,120,144]){
    const pair=[true,false].map(hit=>{
      const hero={x:0,y:0},m=createMotion(hero);
      m.setMove(1,0);m.update(.4);
      m.setTarget(hero.x+94,hit?0:80);
      for(let i=0;i<3;i++)assert.ok(m.trigger('attack'));
      return {hero,m};
    });
    let elapsed=0;
    while(elapsed<1.05){
      const dt=(.5+(seed=seed*16807%2147483647)/2147483647)/fps;
      for(const {m} of pair)m.update(dt);
      elapsed+=dt;
      assert.equal(pair[0].hero.x,pair[1].hero.x);
      assert.equal(pair[0].m.state.index,pair[1].m.state.index);
      assert.equal(pair[0].m.state.action,elapsed<1.005?'attack':'run');
    }
    assert.equal(pair[0].m.target.hits,3);
    assert.equal(pair[1].m.target.hits,0);
  }
});

test('A missed middle hit breaks knockdown, and moving the target clears the chain',()=>{
  for(const replace of [true,false]){
    const m=createMotion({x:0,y:0});
    m.setTarget(60,0);m.trigger('attack');m.update(.14);
    if(replace)m.setTarget(62,0);
    else m.setMove(0,1);
    m.trigger('attack');m.setMove(1,0);m.trigger('attack');m.setMove(0,0);
    m.update(.85);
    assert.equal(m.target.hits,replace?3:2);
    assert.equal(m.target.downs,0);
  }
});

test('Dash resumes the next swing, and cancelling input clears pending attacks',()=>{
  const m=createMotion({x:0,y:0});
  m.trigger('attack');m.update(.23);
  assert.ok(m.trigger('dash'));
  assert.ok(m.trigger('attack'));
  m.update(.12);
  assert.equal(m.state.index,1);
  m.trigger('attack');m.clearInputs();
  m.update(.4);
  assert.equal(m.state.action,'idle');
});

test('A turn out of the thrust pivots diagonally before the first northbound step',()=>{
  const h={x:0,y:0},m=createMotion(h);
  m.setMove(1,0);m.update(.4);
  for(let i=0;i<3;i++)m.trigger('attack');
  m.update(.77);
  assert.equal(m.state.heading,0);
  m.setMove(0,-1);m.update(.16);
  const pivot=pick(m.state,.93);
  assert.equal(m.state.heading,0);
  assert.equal(m.state.runDir,6);
  assert.equal(pivot.cel.id,'transition');
  assert.equal(pivot.cel.x,3*384);
  m.update(.05);
  assert.equal(pick(m.state,.98).dir,6);
  m.update(.04);
  assert.equal(m.state.action,'run');
  assert.ok(m.state.continued);
  assert.equal(pick(m.state,1.02).dir,6);
});

test('Both dummy presets use the same combo with different defense and knockdown',()=>{
  for(const pvp of [false,true]){
    const m=createMotion({x:0,y:0});
    m.target.pvp=pvp;
    m.reset();
    m.trigger('attack');m.holdAttack(true);m.update(.769);
    assert.equal(m.target.hits,3);
    assert.equal(m.target.damage,pvp?13:15);
    assert.ok(Math.abs(m.target.down-(pvp?.4:0))<1e-6);
    m.update(.401);
    assert.equal(m.target.down,0);
  }
});

test('A buffered skill follows the swing and hits once',()=>{
  const m=createMotion({x:0,y:0});
  m.trigger('attack');
  m.update(.134);
  assert.equal(m.target.hits,0);
  assert.ok(m.trigger('skill'));
  m.update(.002);
  assert.equal(m.target.hits,1);
  m.update(.08);
  assert.equal(m.state.action,'skill');
  m.update(.6);
  assert.equal(m.target.hits,2);
});

test('Neither an attack nor a lunge can pass through a narrow wall',()=>{
  const hero={x:0,y:0};
  const m=createMotion(hero,x=>x<30||x>32);
  m.setTarget(55,0);
  for(const action of ['attack','skill','dash']){
    m.trigger(action);
    m.update(.5);
    assert.ok(hero.x<30);
    assert.equal(m.target.hits,0);
  }
});

test('Every strike has eight distinct full poses with tip and guard inside the cell',()=>{
  const unique=new Set();
  for(const [dir,row] of combatFrames.entries()){
    assert.equal(row.length,9);
    for(const [slot,c] of row.entries()){
      unique.add([c.id,c.x,c.y].join('/'));
      for(const [x,y] of [c.tip,c.guard]){
        const sx=c.ax+x/(c.k*scale),sy=c.ay+y/(c.k*scale);
        assert.ok(sx>=c.x&&sx<=c.x+c.w&&sy>=c.y&&sy<=c.y+c.h);
      }
      const index=Math.floor(slot/3),technique=techniques[index];
      const [,,dx,dy]=directions[dir];
      const pose=pick({action:'attack',heading:dir,index,technique,dx,dy,
        age:[technique.cue,technique.strike,technique.release+.008][slot%3]},0);
      assert.equal(pose.cel,c);
      assert.equal(pose.face,1);
    }
  }
  assert.equal(unique.size,72);
});

test('Three rapid taps queue exactly two follow-ups, hit once each and respect opening delay',()=>{
  for(let d=0;d<8;d++){
    const [,,dx,dy]=directions[d],len=Math.hypot(dx,dy);
    const m=createMotion({x:0,y:0});
    m.setTarget(54*dx/len,54*dy/len);
    m.setMove(dx,dy);m.setMove(0,0);
    for(let i=0;i<3;i++)assert.ok(m.trigger('attack'));
    assert.equal(m.trigger('attack'),false);
    for(const [i,t] of techniques.entries()){
      assert.equal(m.state.index,i);
      assert.equal(m.state.heading,d);
      m.update(t.strike-.001);
      assert.equal(m.target.hits,i);
      m.update(.001);
      assert.equal(m.target.hits,i+1);
      m.update(t.hit.freeze);
      assert.ok(Math.abs(m.state.age-t.strike-t.hit.freeze)<1e-6);
      m.update((i===2?t.end:t.chain)-t.strike-t.hit.freeze+1e-10);
    }
    assert.equal(m.state.action,'idle');
    assert.equal(m.target.downs,1);
    assert.ok(m.trigger('attack'));
    m.update(.222);
    assert.equal(m.state.action,'idle');
    m.update(.002);
    assert.equal(m.state.index,0);
  }
});

test('A miss never freezes and a queued turn does not rotate the active blade',()=>{
  const m=createMotion({x:0,y:0});
  m.setTarget(0,50);
  m.trigger('attack');
  m.setMove(0,1);m.trigger('attack');m.setMove(0,0);
  m.update(.18);
  assert.equal(m.target.hits,0);
  assert.equal(m.state.heading,0);
  assert.equal(m.state.freeze,0);
  m.update(.26);
  assert.equal(m.state.heading,2);
  assert.equal(m.target.hits,1);
});

test('The full plaza demo reaches the same post 24 times without a teleport or wall collision',()=>{
  const valid=createSectWalkability();
  for(const fps of [24,60,144]){
    const hero={x:1700,y:1108};
    const m=createMotion(hero,(x,y)=>{assert.ok(valid(x,y));return true});
    const advance=startSparring(m,hero);
    let finished=false,previous=0;
    const starts=[];
    for(let frame=0;frame<fps*25&&!finished;frame++){
      let dt=1/fps;
      while(dt>1e-8){
        const slice=Math.min(dt,1/120),{x,y}=hero;
        finished=advance(slice);
        const s=m.update(slice);
        assert.ok(Math.hypot(hero.x-x,hero.y-y)<slice*500);
        if(s.index===0&&previous!==s.id){
          assert.ok(s.fromRun);
          assert.ok(s.speed>0);
          starts.push(s.heading);previous=s.id;
        }
        dt-=slice;
        if(finished)break;
      }
    }
    assert.ok(finished);
    assert.deepEqual(starts,order);
    assert.equal(m.target.hits,24);
    assert.equal(m.target.damage,104);
    assert.equal(m.target.downs,8);
  }
});
