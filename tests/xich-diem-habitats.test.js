import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landscape,canWalk,camps,encounters,ASH,DECK,ROAD,LAVA} from '../src/maps/xich-diem/layout.js';
import {surfaceHeightAt,terrainHeightAt} from '../src/maps/xich-diem/elevation.js';
import {activity,habitats} from '../src/maps/xich-diem/habitats.js';
import {createTrail} from '../src/maps/xich-diem/ash-trail.js';

const {at}=landscape();
test('Xích Diễm · dấu vết đúng loài, không dời quái hoặc đặt ổ trên đường và công trình',()=>{
  const packs=encounters().filter(p=>p.rank==='normal');
  const signs=habitats();
  assert.equal(signs.length,camps.length);
  assert.equal(signs.filter(p=>p.den).length,21);
  for(const [i,site] of signs.entries()){
    const {x,y,foot,type,den}=site;
    const [a,b]=packs.filter(p=>p.pack===i);
    assert.equal(type,a.type);
    assert.equal(type,b.type);
    assert.equal(foot,y-surfaceHeightAt(x,y));
    assert.ok(canWalk(x,y));
    assert.ok(Math.hypot(x-(a.x+b.x)/2,y-(a.y+b.y)/2)<265);
    if(!den)continue;
    for(let u=-36;u<=36;u+=6)for(let v=-16;v<=16;v+=4){
      assert.equal(at(x+u,y+v),ASH);
      assert.ok(canWalk(x+u,y+v));
      assert.equal(surfaceHeightAt(x+u,y+v),terrainHeightAt(x+u,y+v));
    }
  }
});

test('Xích Diễm · 21 ổ thú và 8 ấn Hỏa Vệ tắt riêng theo sinh vật còn sống',()=>{
  const roster=encounters();
  const alive=units=>({dots:units.map(m=>[m.x,m.y,['normal','elite','mini','boss'].indexOf(m.rank)])});
  const sites=habitats();
  assert.equal(sites.filter(s=>s.guard).length,8);
  for(const [i,s] of sites.entries()){
    const lit=Number(s.den)+(s.guard?2:0);
    assert.equal(activity(s,alive(roster)),lit);
    assert.equal(activity(s,alive(roster.filter(m=>m.pack!==i))),0);
    assert.equal(activity(s,alive(roster.filter(m=>m.rank!=='elite'))),Number(s.den));
    assert.equal(activity(s,alive(roster.filter(m=>m.rank!=='normal'))),s.guard?2:0);
    assert.equal(activity(s,{open:true,...alive(roster)}),0);
    assert.equal(activity(s,{dots:[[s.a,s.b,2],[s.a,s.b,3]]}),0);
  }
});

test('Xích Diễm · vảy rơi nằm trên nền phẳng, ấn Hỏa Vệ bám đúng mặt đất',()=>{
  for(const {x,y,sign,guard,den,plane,foot} of habitats()){
    if(!den)assert.deepEqual(plane,{dx:0,dy:1});
    if(!guard)continue;
    const u=sign*(den?-30:-22),v=den?15:7;
    const h=y+v-surfaceHeightAt(x+u,y+v);
    assert.ok(canWalk(x+u,y+v));
    assert.ok(Math.abs(h-(foot+u*plane.dx+v*plane.dy))<1);
  }
});

test('Xích Diễm · bước chân bám cao độ theo quãng đường, cùng vị trí ở 30/60/120 khung hình',()=>{
  function traverse(fps){
    const step=createTrail(()=>ASH);
    let marks;
    for(let i=0;i<=fps;i++){
      marks=step({x:1400,y:3620+120*i/fps,stride:i},i/fps,true);
    }
    assert.equal(marks.length,8);
    return marks.map(({x,y,time})=>{
      const planY=3620+time*120;
      assert.ok(Math.abs(y-(planY-surfaceHeightAt(x,planY)))<1e-6);
      return [x,y,Math.round(time*1000)];
    });
  }
  assert.deepEqual(traverse(30),traverse(60));
  assert.deepEqual(traverse(120),traverse(60));
});

test('Xích Diễm · bụi chỉ xuất hiện trên tro và khi tiếp đất, ngắt ở truyền tống và giảm hiệu ứng',()=>{
  const walk=(tile,extra={},x=1300,y=3420)=>{
    const step=createTrail(()=>tile);
    const hero={x,y,stride:10,...extra};
    step(hero,1,true);
    hero.x+=10;
    return step(hero,1.1,true);
  };
  for(const kind of [DECK,ROAD,LAVA])assert.equal(walk(kind).length,0);
  assert.equal(walk(ASH,{},3900,5496).length,0);
  for(const state of [{mounted:'deer'},{player:{flightLevel:1}},{jumpProgress:0},{airDashing:true}]){
    assert.equal(walk(ASH,state).length,0);
  }
  const step=createTrail(()=>ASH);
  const hero={x:1320,y:3420,stride:10,jumpProgress:.7};
  step(hero,1,true);
  hero.jumpProgress=undefined;
  assert.equal(step(hero,1.1,true)[0].land,true);
  assert.equal(step(hero,1.2,true).length,1);
  hero.x+=400;
  assert.equal(step(hero,1.3,true).length,0);
  hero.x+=55;
  assert.ok(step(hero,1.4,true).length>0);
  assert.equal(step(hero,1.5,false).length,0);
  assert.equal(step(hero,1.6,true).length,0);
});
