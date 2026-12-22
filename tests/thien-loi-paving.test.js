import test from 'node:test';
import assert from 'node:assert/strict';
import {landscape,canWalk,POOL,ROAD} from '../src/maps/thien-loi/layout.js';
import {project,courtLift} from '../src/maps/thien-loi/elevation.js';
import {surveyWays,across,sillPoint,forks,pitch,wayField} from '../src/maps/thien-loi/road-plan.js';
import {uplands} from '../src/maps/thien-loi/uplands.js';

const land=landscape(),ways=surveyWays(land.bridges);

test('Thiên Lôi · hai mép từng đường khớp bậc cuối cầu, mặt bậc không gập khi chiếu theo dốc',()=>{
  assert.equal(ways.length,32);
  for(const [i,{rows}] of ways.entries()){
    const b=land.bridges[i>>1],dir=i%2?1:-1,d=dir===1?b.end:b.start;
    const at=(t,f)=>project(...sillPoint(b,d,dir,t/4,f*dir));
    for(const side of [-1,1]){
      const [x,y]=project(...across(rows[0],side));
      const [u,v]=at(4,side);
      assert.ok(Math.hypot(x-u,y-v)<1e-6);
    }
    for(let j=0;j<4;j++){
      const slab=[at(j,-1),at(j,1),at(j+1,1),at(j+1,-1)];
      for(let k=0;k<4;k++){
        const [x,y]=slab[k],[u,v]=slab[(k+1)%4],[a,c]=slab[(k+2)%4];
        assert.ok((a-x)*(v-y)>(u-x)*(c-y));
      }
    }
  }
});

test('Thiên Lôi · đường cong nằm trên đất, cả hai lề ngoài sân đều đi được',()=>{
  for(const {rows} of ways)for(let i=1;i<rows.length;i++){
    for(const side of [-1,-.75,0,.75,1]){
      const [x,y]=across(rows[i-1],side),[u,v]=across(rows[i],side);
      for(let j=0;j<=4;j++){
        const a=x+(u-x)*j/4,b=y+(v-y)*j/4;
        assert.ok(land.bank(a,b)>=0&&land.at(a,b)!==POOL);
        if(!courtLift(a,b))assert.ok(canWalk(a,b));
      }
    }
  }
});

test('Thiên Lôi · mỗi ngã ba đón đủ ba nhánh, kể cả vòng lát bên hồ',()=>{
  for(const [x,y,r] of forks){
    assert.equal(land.at(x,y),ROAD);
    const branches=ways.filter(({rows})=>{
      const last=rows.at(-1);
      return Math.hypot(x-last.x,(y-last.y)/pitch)<r;
    });
    assert.equal(branches.length,3);
    for(const {rows} of branches)for(const side of [-1,1]){
      const [a,b]=across(rows.at(-1),side);
      assert.ok(Math.hypot(x-a,(y-b)/pitch)<r);
    }
    for(let i=0;i<96;i++){
      const t=i*Math.PI/48;
      assert.ok(canWalk(x+r*Math.cos(t),y+r*pitch*Math.sin(t)));
    }
  }
});

test('Thiên Lôi · vệt đất mòn và bóng cây trùng nhau khi chia ô vẽ sát ngã ba',()=>{
  const left=1600,top=4160,span=320;
  function sample(x,y,size){
    const {distance}=wayField(ways,x,y,size);
    const floor=uplands(x,y,size,land,distance);
    const data=new Uint8ClampedArray(size*size);
    for(let j=0;j<size;j+=2)for(let i=0;i<size;i+=2)
      floor(data,j*size+i*2,x+i,y+j);
    return new Uint32Array(data.buffer);
  }
  const full=sample(left,top,2*span);
  for(const dx of [0,span])for(const dy of [0,span]){
    const tile=sample(left+dx,top+dy,span);
    for(let j=0;j<span/2;j++){
      const start=(dy/2+j)*span+dx/2;
      assert.deepEqual(tile.subarray(j*span/2,(j+1)*span/2),full.subarray(start,start+span/2));
    }
  }
});
