import {test} from 'node:test';
import assert from 'node:assert/strict';
import {huntAttackContains,huntSpecies} from '../src/maps/regional-hunts.js';
import {trialById,trialSpeciesId,trialSpawns} from '../src/maps/trials.js';
import {attackClock,strikePoint} from '../src/maps/xich-diem/impact.js';
import {chamberClock} from '../src/maps/xich-diem/throne.js';
import {groundPointAt} from '../src/maps/xich-diem/elevation.js';
import {landmarks} from '../src/maps/xich-diem/map.js';
import {nearbyLights,incidentLight} from '../src/maps/xich-diem/lava-light.js';
import {sealLamps,landscape,ASH,sites} from '../src/maps/xich-diem/layout.js';
import {sealTiming} from '../src/maps/xich-diem/fire-art.js';

const trial=trialById.get('xich-diem'),ape=trialSpeciesId(trial,'boss');
const sealed={open:false},open={open:true},win={open:true,cleared:true};
const gate={x:3900,y:1520},floor={x:3880,y:977};
test('Ma Viên · thức tỉnh một lần khi đến điện, tắt dần sau chiến thắng',()=>{
  const clock=chamberClock();
  assert.equal(clock(sealed,gate,sealed,10).power,0);
  assert.equal(clock(open,gate,open,300).power,0);
  assert.equal(clock(open,gate,open,8300).power,0);
  assert.equal(clock(open,floor,open,10000).age,0);
  assert.ok(clock(open,floor,open,10300).power>0);
  assert.ok(clock(open,floor,open,11100).flash>.7);
  assert.equal(clock(open,gate,open,13700).flash,0);
  assert.equal(clock(open,floor,open,17000).power,1);
  assert.ok(clock(win,floor,{...win,after:720},18000).power<1);
  assert.equal(clock(win,floor,{...win,after:1800},19000).power,0);
  clock(sealed,gate,sealed,19500);
  assert.equal(clock(open,floor,open,20200).age,0);
});
test('Ma Viên · admin, vào lại và giảm chuyển động bỏ qua hoạt cảnh thức tỉnh',()=>{
  const clock=chamberClock();
  clock(null,floor,sealed,0);
  assert.equal(clock(open,floor,open,1000).power,1);
  clock(sealed,floor,sealed,1100);
  assert.equal(clock(open,floor,open,1200,true).flash,0);
  assert.equal(clock(open,floor,open,1300).age,Infinity);
  assert.equal(clock(win,floor,{...win,after:Infinity},1600,true).power,0);
});
test('Ma Viên · ánh lửa phản ứng với chiêu đang tụ, giảm chuyển động giữ ánh sáng ổn định',()=>{
  const clock=chamberClock();
  const boss={phase:'windup',attack:{duration:720,remaining:45}};
  assert.ok(clock(open,floor,open,10,false,boss).heat>.85);
  assert.equal(clock(open,floor,open,12,true,boss).charge,0);
});
test('Xích Diễm · vết nứt theo đúng hình chiêu của máy chủ trên thềm và dốc',()=>{
  for(const id of new Set(trialSpawns(trial).map(m=>m.species))){
    for(const [index,skill] of huntSpecies.get(id).attacks.entries()){
      const m={id,species:id,hp:10,phase:'recovery',dx:-.6,dy:.8};
      for(const y of [843,1112,1210,2322,3796,5120]){
        m.attack={index,x:3900,y,remaining:skill.recovery-50,duration:skill.recovery};
        const [hit]=attackClock()([m],100);
        assert.ok(hit);
        for(let i=0;i<18;i++){
          const [x,v]=strikePoint(hit,.05+i*.055,skill.shape==='circle'?i*.84:(i-9)*.11);
          assert.ok(huntAttackContains(skill,m.attack,m,groundPointAt(x,v)),id+' '+skill.name);
        }
      }
    }
  }
});
test('Nham Thạch Bạo · nội suy giữa gói tin, không tự đánh sớm, hết lửa theo thời gian chiêu',()=>{
  const tick=attackClock(),skill=huntSpecies.get(ape).attacks[2];
  const a={index:2,x:3990,y:840,duration:skill.windup,remaining:31};
  const boss={species:ape,id:'boss',phase:'windup',attack:a,hp:12};
  assert.equal(tick([boss],1)[0].windup,true);
  assert.equal(tick([boss],300)[0].windup,true);
  boss.phase='recovery';a.duration=skill.recovery;a.remaining=skill.recovery;
  assert.equal(tick([boss],500)[0].f,0);
  assert.ok(tick([boss],550)[0].f>0);
  a.remaining=skill.recovery-skill.linger;
  assert.equal(tick([boss],2000).length,0);
  assert.equal(tick([],2010).length,0);
});
test('Xích Diễm · bóng đổ phản ứng đúng phía, ánh hắt biến mất khi tắt lư',()=>{
  const at=()=>ASH,lamps=landscape().props.filter(p=>p.kind==='brazier'&&p.y===sealLamps.y)
    .map(p=>({...p,planY:p.y}));
  const bounds={x:3500,y:1370,width:800,height:620};
  const lights=nearbyLights(lamps,bounds,0,true,{age:0});
  assert.equal(lights.length,2);
  const {x,y}=lights[0];
  assert.ok(incidentLight(at,x-48,y,y,lights).dx>0);
  assert.ok(incidentLight(at,x+48,y,y,lights).dx<0);
  assert.equal(nearbyLights(lamps,bounds,0,true,{age:sealTiming.extinguish}).length,0);
});
test('Xích Diễm · minimap cập nhật Hộ Pháp, kết giới và Ma Viên, không dịch điểm đến',()=>{
  const west=landmarks({counts:[26,3,1],dots:[[6280,1624,2]]});
  assert.match(west[4].siteName,/Đã hạ/);
  assert.doesNotMatch(west[5].siteName,/Đã hạ/);
  assert.match(west[6].siteName,/1\/2/);
  assert.match(landmarks(open)[6].siteName,/mở/);
  assert.match(landmarks(win)[7].siteName,/trấn diệt/);
  for(const marks of [west,landmarks(open),landmarks(win)])
    assert.deepEqual(marks.map(p=>[p.name,p.x,p.y]),sites);
});
