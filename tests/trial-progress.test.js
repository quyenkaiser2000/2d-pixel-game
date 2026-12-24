import test from 'node:test';
import assert from 'node:assert/strict';
import {bindTrialProgress} from '../src/ui/trial-progress.js';
import {trials} from '../src/maps/trials.js';
import {createSealClock,drawInMs,fixtures,lampPower,releaseMs} from '../src/maps/van-moc/landmarks.js';

function setup(){
  const nodes=new Map();
  function get(name){
    if(!nodes.has(name))nodes.set(name,{
      hidden:false,style:{setProperty(){}},
      classList:{toggle(key,value){this[key]=value;}},
      setAttribute(key,value){this[key]=value;},
      querySelector:key=>get(name+' '+key)
    });
    return nodes.get(name);
  }
  const rows=['normal','elite','mini','bats'].map(get);
  get('ul').querySelectorAll=()=>rows;
  const notice=get('notice');
  notice.hidden=true;
  const panel={...get('panel'),hidden:true,querySelector:get,ownerDocument:{getElementById:()=>notice}};
  let clicks=0;
  const update=bindTrialProgress(panel,()=>++clicks);
  return {panel,rows,get,notice,update,clicks:()=>clicks};
}

for(const plan of trials)test(plan.name+' · one unlock per run, including when folded',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {panel,get,rows,update,notice,clicks}=setup();
  const id=plan.id;
  const counts=[...plan.counts];
  counts[2]--;
  const data={id,counts,open:false,cleared:false,remaining:61301,mode:1,revives:2};
  update(id,data);
  assert.equal(panel.hidden,false);
  assert.equal(get('time').textContent,'1:02');
  assert.equal(get('[data-find] span').textContent,'Tìm quái · Còn 1');
  assert.deepEqual(rows.map(r=>r.classList.complete),[true,true,false,undefined]);
  assert.deepEqual(rows.map(r=>r.hidden),[false,false,false,true]);
  assert.equal(notice.hidden,true);
  get('button').onclick();
  assert.equal(get('button')['aria-expanded'],'false');
  const open={...data,counts:plan.counts,open:true,openedAge:0};
  update(id,open);
  assert.equal(notice.hidden,false);
  assert.equal(get('notice span').textContent,plan.boss+' · '+plan.bossArea);
  assert.equal(get('ul').hidden,true);
  assert.equal(get('p').hidden,false);
  assert.equal(get('section').hidden,true);
  get('button').onclick();
  get('[data-find]').onclick();
  assert.equal(clicks(),1);
  assert.equal(get('[data-find] span').textContent,'Tìm thủ lĩnh');
  t.mock.timers.tick(3000);
  update(id,{...open,openedAge:3000});
  t.mock.timers.tick(1000);
  assert.equal(notice.hidden,true);
  update(id,{...open,openedAge:4000});
  assert.equal(notice.hidden,true);
  update(id,{...open,cleared:true});
  assert.equal(get('[data-find]').hidden,true);
  assert.equal(get('ul').hidden,false);
  assert.ok(rows.filter(r=>!r.hidden).every(r=>r.classList.complete));
  assert.equal(get('.trial-goal span').textContent,'Đã vượt bí cảnh');
  update('tong-mon',open);
  assert.equal(panel.hidden,true);
  update(id,data);
  update(id,open);
  assert.equal(notice.hidden,false);
  update(id,undefined);
  assert.equal(notice.hidden,true);
});

test('No false unlock on entry, preview, reconnect or a change of dungeon',()=>{
  const {get,update,notice}=setup();
  const data={id:'van-moc',counts:[0,0,0],mode:2,remaining:90000,revives:1,open:true,cleared:false};
  update(data.id,data,true);
  assert.equal(get('.trial-meta span').textContent,'∞ hồi sinh');
  assert.equal(notice.hidden,true);
  update(data.id,undefined);
  update(data.id,data);
  assert.equal(notice.hidden,true);
  update(data.id,{...data,open:false});
  update('thien-loi',{...data,id:'thien-loi'});
  assert.equal(notice.hidden,true);
  assert.equal(get('p strong').textContent,'Cửu Thiên Lôi Long');
});

test('Đổi tab vẫn theo dõi đồng hồ, mục tiêu và lần mở ấn, đổi bí cảnh trở về tiến trình',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {get,update,notice,panel}=setup();
  const id='xich-diem';
  const data={id,counts:[4,1,0],mode:0,remaining:604000,revives:5,open:false,cleared:false};
  update(id,data);
  const party=get('#trial-party'),goals=get('#trial-goals');
  assert.ok(party.hidden&&!goals.hidden);
  get('#trial-party-tab').onclick();
  update(id,{...data,counts:[5,1,0],remaining:603000,revives:4});
  assert.ok(goals.hidden&&!party.hidden);
  assert.equal(get('#trial-party-tab')['aria-pressed'],'true');
  assert.equal(get('time').textContent,'10:03');
  assert.equal(get('.trial-meta span').textContent,'4 hồi sinh');
  assert.equal(get('.trial-goal b').textContent,'6/60');
  get('button').onclick();
  get('button').onclick();
  assert.ok(goals.hidden&&!party.hidden);
  update(id,{...data,counts:[50,8,2],open:true});
  assert.equal(notice.hidden,false);
  assert.equal(get('.trial-goal span').textContent,'Kết giới đã mở');
  get('#trial-goals-tab').onclick();
  assert.ok(party.hidden&&!goals.hidden);
  assert.equal(get('[data-find] span').textContent,'Tìm thủ lĩnh');
  get('#trial-party-tab').onclick();
  update('thien-loi',{...data,id:'thien-loi'});
  assert.ok(party.hidden&&!goals.hidden);
  assert.equal(get('#trial-goals-tab')['aria-pressed'],'true');
  update('tong-mon',undefined);
  assert.ok(panel.hidden&&notice.hidden);
});

test('Tinh Trụ hiển thị số người trên bệ sau khi dọn quái',()=>{
  const {get,update}=setup();
  const data={id:'dong-bang-mach',counts:[24,4,1,0],mode:0,remaining:60000,ritual:{required:2,mask:1}};
  update(data.id,data);
  assert.equal(get('.trial-goal b').textContent,'1/2');
  assert.equal(get('[data-find] span').textContent,'Tìm bệ truyền lực');
  update(data.id,{...data,ritual:{required:2,mask:3}});
  assert.equal(get('[data-find]').hidden,true);
});

test('Vạn Mộc · both gates drain between snapshots and entrance lamps remain lit',()=>{
  const clock=createSealClock();
  const lamps=fixtures.filter(p=>p.kind==='lamp');
  const gate=lamps.filter(p=>p.gate!==undefined),entry=lamps.filter(p=>p.gate===undefined);
  assert.deepEqual(gate.map(p=>p.gate),[0,0,1,1]);
  assert.equal(entry.length,2);
  const open={open:true,openedAge:26};
  assert.equal(clock({open:false},false,600),0);
  assert.equal(clock(open,false,1026),26);
  assert.equal(clock(open,false,1042),42);
  assert.equal(clock({...open,openedAge:92},false,1094),94);
  for(const lamp of gate){
    assert.equal(lampPower(lamp,0),1);
    assert.equal(lampPower(lamp,clock(open,false,1000+drawInMs/2)),.5);
    assert.equal(lampPower(lamp,1000),0);
  }
  for(const lamp of entry)assert.equal(lampPower(lamp,Infinity),1);
  assert.equal(clock({...open,openedAge:releaseMs},false,3000),Infinity);
  assert.equal(clock({open:false},false,4000),0);
  assert.equal(clock(open,true,4200),Infinity);
  assert.equal(clock(open,false,4300),Infinity);
});

test('Động Băng Mạch · hai chặng: quái mở phong ấn mỏ, dơi mở đường tới Hồ Lõi',()=>{
  const {get,rows,update,panel}=setup();
  const data={id:'dong-bang-mach',counts:[3,0,0,0],crystal:false,open:false,cleared:false,remaining:719000,mode:0,revives:5};
  update(data.id,data);
  assert.equal(panel.hidden,false);
  assert.equal(get('time').textContent,'11:59');
  assert.deepEqual([get('.trial-goal span').textContent,get('.trial-goal b').textContent],['Phá phong ấn mỏ','3/29']);
  assert.equal(get('[data-find] span').textContent,'Tìm quái · Còn 26');
  assert.deepEqual(rows.map(r=>[r.hidden,r.querySelector('b').textContent]),[[false,'3/24'],[false,'0/4'],[false,'0/1'],[false,'0/3']]);
  update(data.id,{...data,counts:[24,4,1,1],crystal:true});
  assert.deepEqual([get('.trial-goal span').textContent,get('.trial-goal b').textContent],['Hạ dơi băng','1/3']);
  assert.equal(get('[data-find] span').textContent,'Tìm dơi · Còn 2');
  update(data.id,{...data,counts:[24,4,1,3],crystal:true,open:true});
  assert.equal(get('.trial-goal span').textContent,'Đường tới Hồ Lõi đã mở');
  assert.equal(get('p strong').textContent,'Hàn Băng Huyền Thú');
});
