import test from 'node:test';
import assert from 'node:assert/strict';
import {landscape} from '../src/maps/thien-loi/layout.js';
import {project} from '../src/maps/thien-loi/elevation.js';
import {conductor,pulseAt,receiver} from '../src/maps/thien-loi/discharge.js';
import {buildSnag} from '../src/maps/thien-loi/snags.js';

const {props}=landscape();
const sources=props.map(conductor).filter(Boolean);

test('Thiên Lôi · chỉ một số đá và cây khô dẫn sét, tinh thể không mang vết sét',()=>{
  const stone=sources.filter(s=>!s.tree);
  assert.equal(stone.length,8);
  assert.equal(sources.length-stone.length,4);
  assert.equal(sources.filter(s=>s.strike).length,1);
  assert.equal(new Set(sources.map(s=>s.phase)).size,sources.length);
  for(const p of props)if(!['peak','dead'].includes(p.kind))assert.equal(conductor(p),undefined);
});

test('Thiên Lôi · trụ đón sét và tia trên trời dùng cùng một nhịp và độ cao',()=>{
  const p=props.find(p=>conductor(p)?.strike);
  assert.deepEqual(project(p.x,p.y,receiver.rise),[1096,2458]);
  const charge=conductor(p),impact=receiver.period-receiver.phase;
  assert.equal(pulseAt(charge,impact-.01),undefined);
  assert.ok(pulseAt(charge,impact+.01).head<.5);
  assert.equal(pulseAt(charge,impact+.1).head,1);
  assert.equal(pulseAt(charge,impact+1.2),undefined);
  assert.equal(pulseAt(charge,impact+receiver.period+.1).cycle,2);
});

test('Thiên Lôi · mỗi nhịp có khoảng lặng, tia chính, tia dội và tắt hẳn',()=>{
  for(const s of sources){
    let quiet=0,returns=0;
    for(let i=0;i<900;i++){
      const t=i/60,p=pulseAt(s,t);
      if(!p){quiet++;continue;}
      assert.ok(p.power>0&&p.power<=1&&p.head>0&&p.head<=1);
      if(p.age>=p.echo&&p.age-p.echo<1/60){
        assert.equal(p.head,1);
        assert.ok(p.power>pulseAt(s,t-1/60).power);
        returns++;
      }
    }
    assert.ok(quiet>900*.6&&returns>=2);
  }
});

test('Thiên Lôi · các đường điện trên cành bám từ gốc tới từng đầu cành riêng',()=>{
  for(let i=0;i<5;i++)for(const side of [-1,1]){
    const {branches}=buildSnag(i,side);
    const tips=new Set();
    for(const path of branches){
      assert.equal(Math.hypot(...path[0]),0);
      for(const [x,y] of path)assert.ok(Math.abs(x)<97&&y>=0&&y<160);
      tips.add(path.at(-1).join());
    }
    assert.equal(tips.size,4);
  }
});
