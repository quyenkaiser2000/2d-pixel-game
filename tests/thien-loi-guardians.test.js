import test from 'node:test';
import assert from 'node:assert/strict';
import {canWalk,cell,guardianBase,landscape} from '../src/maps/thien-loi/layout.js';
import {courtLift,plinth,surfaceHeightAt} from '../src/maps/thien-loi/elevation.js';
import {watch} from '../src/maps/thien-loi/qilin.js';

const {props}=landscape();
const gates=props.filter(p=>p.kind==='gate'||p.kind==='seal');
const guardians=props.filter(p=>p.kind==='qilin');
const pairAt=gate=>guardians.filter(p=>p.y>gate.y&&p.y<gate.y+100).sort((a,b)=>a.x-b.x);

test('Thiên Lôi · kỳ lân nhìn theo người đi ngang ở cả hai cổng, nghỉ khi ở xa hoặc giảm chuyển động',()=>{
  for(const gate of gates){
    const pair=pairAt(gate);
    const gazes=pair.map(obj=>{
      const p={...obj,planY:obj.y,y:obj.y-surfaceHeightAt(obj.x,obj.y)};
      const hero={x:gate.x,y:obj.y+36};
      const rest=watch(p,undefined,false);
      assert.deepEqual(watch(p,hero,true),rest);
      assert.deepEqual(watch(p,{x:gate.x,y:hero.y+420},false),rest);
      assert.deepEqual(watch(p,{x:gate.x,y:hero.y-200},false),rest);
      const ahead=watch(p,hero,false);
      assert.ok(ahead.attention>.7&&ahead.v>0&&ahead.u>0);
      assert.ok(watch(p,{x:obj.x,y:hero.y},false).u<0);
      return ahead;
    });
    assert.deepEqual(gazes[0],gazes[1]);
  }
});

test('Thiên Lôi · hai đôi kỳ lân quay vào cổng, bệ đá nằm trọn trên mặt sân',()=>{
  assert.equal(gates.length,2);
  assert.equal(guardians.length,4);
  const {width,depth,cut}=guardianBase;
  for(const gate of gates){
    const pair=pairAt(gate);
    assert.deepEqual(pair.map(p=>p.flip),[false,true]);
    const [left,right]=pair;
    assert.equal(gate.x-left.x,right.x-gate.x);
    assert.equal(left.y,right.y);
    for(const {x,y} of pair){
      const z=surfaceHeightAt(x,y);
      assert.ok(!canWalk(x,y));
      for(const s of [-1,1]){
        assert.ok(!canWalk(x+s*48,y));
        assert.ok(!canWalk(x,y+s*16));
        for(const t of [-1,1]){
          assert.ok(canWalk(x+s*52,y+t*16));
          for(const [dx,dy] of [[width,depth-cut],[width-cut,depth]]){
            const u=x+s*dx,v=y+t*dy/2;
            assert.equal(courtLift(u,v),plinth);
            assert.equal(surfaceHeightAt(u,v),z);
          }
        }
      }
    }
  }
});

test('Thiên Lôi · đi giữa cổng và vòng sát hai bệ, chỉ phong ấn đóng mới chặn lối giữa',()=>{
  for(const gate of gates){
    for(const dx of [-24,0,24])for(let dy=-48;dy<=100;dy+=4){
      assert.ok(canWalk(gate.x+dx,gate.y+dy,true));
      assert.equal(canWalk(gate.x+dx,gate.y+dy,false),gate.kind!=='seal'||dy>=0);
    }
    for(const {x,y} of pairAt(gate)){
      const s=Math.sign(x-gate.x);
      const gap=Math.abs(x-gate.x)-guardianBase.width-2*cell;
      for(let d=0;d<=gap;d+=4)assert.ok(canWalk(gate.x+s*d,y,false));
      for(let v=gate.y+20;v<=y+32;v+=4)assert.ok(canWalk(gate.x+s*gap,v,false));
    }
  }
});
