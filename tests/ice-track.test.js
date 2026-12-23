import test from 'node:test';
import assert from 'node:assert/strict';
import {bankField,canWalk,fixtures,projectY} from '../src/maps/dong-bang-mach/layout.js';
import {cartFrames,halfGauge,loop,railHeight,spur} from '../src/maps/dong-bang-mach/mine-track.js';

test('Ray khép vòng, rẽ theo tiếp tuyến và giữ khổ trên mặt đất ở cả hai hướng',()=>{
  for(const n of [-halfGauge,halfGauge]){
    assert.deepEqual(loop[0].at(n,railHeight),loop.at(-1).at(n,railHeight));
    assert.deepEqual(spur[0].at(n,railHeight),loop[0].at(n,railHeight));
  }
  for(const track of [loop,spur]){
    let last;
    for(const row of track){
      if(last){
        assert.ok(row.d>last.d);
        assert.ok(row.dx*last.dx+row.dy*last.dy>.998,'Góc gãy ở '+row.d);
      }
      const [x,y]=row.plan(-halfGauge),[u,v]=row.plan(halfGauge);
      assert.ok(Math.abs(Math.hypot(x-u,(y-v)/.64)-halfGauge*2)<1e-7);
      assert.ok(bankField(x,y)>0&&bankField(u,v)>0);
      last=row;
    }
  }
});

test('Cả bốn bánh của mỗi xe nằm trên mặt ray đã chiếu cao độ',()=>{
  assert.equal(cartFrames.length,fixtures.length);
  for(const {x,y,contacts,point} of cartFrames){
    assert.equal(contacts.length,4);
    assert.equal(canWalk(x,y),false);
    for(const {s,n,at:[u,v]} of contacts){
      const [a,b]=point(s,n,railHeight);
      assert.ok(Math.hypot(u-a,v-b)<1.5,'Bánh rời trục thân xe');
      // Independently intersect the projected running surface at wheel x.
      const px=x+u,py=projectY(x,y)+v;
      const sign=x===fixtures[0].x?1:-1;
      const aligned=loop.some((row,i)=>{
        if(i===0||Math.abs(row.x-x)>90||Math.abs(row.y-y)>90)return false;
        const [x0,y0]=loop[i-1].at(sign*n,railHeight),[x1,y1]=row.at(sign*n,railHeight);
        const t=(px-x0)/(x1-x0);
        return t>=0&&t<=1&&Math.abs(y0+(y1-y0)*t-py)<1e-6;
      });
      assert.ok(aligned,'Sai tiếp điểm tại '+[x,y,s,n]);
    }
  }
});

test('Lối lát đá qua ray và điểm cuối đường nhánh vẫn đi được',()=>{
  for(const [x,y] of [[3255,6775],[4138,6411],[2890,6534]]){
    for(let i=-34;i<=34;i+=2)assert.ok(canWalk(x,y+i));
  }
});
