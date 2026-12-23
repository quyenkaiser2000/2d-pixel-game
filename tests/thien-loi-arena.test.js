import assert from 'node:assert/strict';
import test from 'node:test';
import {trialById,trialSpawns} from '../src/maps/trials.js';
import {arena,sockets} from '../src/maps/thien-loi/arena-plan.js';
import {createArenaCycle} from '../src/maps/thien-loi/arena-storm.js';
import {canWalk,cell,courts,landscape,zoneAt} from '../src/maps/thien-loi/layout.js';
import {groundPointAt,project,surfaceHeightAt,terrainRise} from '../src/maps/thien-loi/elevation.js';
import {apronLength,sillPoint} from '../src/maps/thien-loi/road-plan.js';

const {x,y,w,h,cut,rise,run,steps}=arena;
const near=(u,v)=>assert.ok(Math.abs(u-v)<.0002,u+' != '+v);

test('Lôi Ngục · mở phong ấn từ xa, tới sân, cuồng nộ và báo chiêu',()=>{
  const cycle=createArenaCycle(),room={open:false},boss={hp:100,maxHp:100,phase:'idle'};
  const sample=(time,nearby=true)=>cycle(time,room,boss,nearby,false);
  assert.equal(sample(0).power,0);
  room.open=true;
  assert.equal(sample(40,false).awakening,0);
  assert.ok(sample(41).age<0);
  const surge=sample(42.46);
  assert.ok(surge.ages.every(age=>age>0&&age<.21));
  assert.ok(surge.energy.every(charge=>charge>.6));
  assert.ok(surge.wave>0&&surge.wave<1);
  assert.equal(sample(44.1).wave,-1);
  assert.equal(sample(44.4).rage,0);
  boss.hp=50;
  assert.ok(sample(45).age<0);
  assert.ok(sample(45.3).rage>.5);
  boss.phase='windup';
  assert.ok(sample(45.5).focus>.95);
  assert.ok(sample(46.35).awakening>.99);
  boss.phase='recovery';
  assert.ok(sample(46.6).focus<.5);
  room.cleared=true;
  for(let i=0;i<12;i++)sample(47+i/4);
  const end=sample(50);
  assert.equal(end.power,0);
  assert.equal(end.volume,0);
  assert.equal(end.wave,-1);
  assert.deepEqual(end.energy,[0,0,0,0]);
});

test('Lôi Ngục · giảm chuyển động giữ màu cuồng nộ và tắt sét động',()=>{
  const sample=createArenaCycle(),room={open:true},boss={hp:1,maxHp:100};
  sample(118,room,boss,true,false);
  const state=sample(0,room,boss,true,true);
  assert.equal(state.rage,1);
  assert.equal(state.awakening,0);
  assert.equal(state.wave,-1);
  assert.deepEqual(state.energy,[0,0,0,0]);
  assert.ok(sample(125,room,boss,true,false).age<0);
});

test('Lôi Ngục · tên khu vực và vị trí Lôi Long trùng tâm đấu trường khi giải phong ấn',()=>{
  const trial=trialById.get('thien-loi');
  const boss=trialSpawns(trial).find(p=>p.rank==='boss');
  assert.deepEqual([boss.x,boss.y],[x,y]);
  assert.equal(zoneAt(x,y),trial.bossArea);
  assert.ok(courts.some(([a,b,u,v])=>a===x&&b===y&&u===w&&v===h));
  assert.ok(!canWalk(x,y,false));
  assert.ok(canWalk(x,y,true));
});

test('Lôi Ngục · bốn đế trụ vát góc là các vật cản duy nhất trên toàn mặt sân và bậc đá',()=>{
  const {props,bank}=landscape();
  const spires=props.filter(p=>p.kind==='receiver').sort((a,b)=>a.socket-b.socket);
  assert.equal(spires.length,4);
  assert.deepEqual(spires.map(p=>[p.x-x,p.y-y]),sockets);
  for(const p of spires)assert.equal(surfaceHeightAt(p.x,p.y),terrainRise+rise);
  // Scan at collision-grid centres, including the old palace and wing foundations.
  const extent=Math.floor((h+run)/cell)*cell;
  for(let v=-extent;v<=extent;v+=cell){
    const edge=Math.min(w+run,w+h-cut+run*Math.SQRT2-Math.abs(v));
    for(let u=-Math.floor(edge/cell)*cell;u<=edge;u+=cell){
      const blocked=sockets.some(([a,b])=>{
        const dx=Math.abs(u-a),dy=Math.abs(v-b);
        return dx<=66&&dy<=31&&dx+dy*2<=97;
      });
      assert.ok(bank(x+u,y+v)>0);
      assert.equal(canWalk(x+u,y+v,true),!blocked,[u,v].join());
    }
  }
});

test('Lôi Ngục · năm bậc dọc bốn góc cắt khớp với điểm bấm và mặt đường ở đầu cầu Nam',()=>{
  assert.equal(steps,5);
  for(const sx of [-1,1])for(const sy of [-1,1]){
    for(let i=0;i<=steps;i++){
      const d=run*i/steps*Math.SQRT1_2;
      const u=x+sx*(w-cut/2+d),v=y+sy*(h-cut/2+d);
      near(surfaceHeightAt(u,v),terrainRise+rise*(1-i/steps));
      near(groundPointAt(...project(u,v)).y,v);
      assert.ok(canWalk(u,v,true));
    }
  }
  const b=landscape().bridges.find(b=>b.along(b.length).y===y);
  const foot=y+h+run;
  assert.ok(b&&b.end+apronLength(b)<b.length);
  for(const side of [-1,0,1]){
    const [u,v]=sillPoint(b,b.end,1,1,side);
    assert.ok(v>=foot&&v-foot<cell);
    near(surfaceHeightAt(u,v),terrainRise);
  }
});
