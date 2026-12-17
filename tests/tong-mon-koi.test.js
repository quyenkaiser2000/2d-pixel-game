import assert from 'node:assert/strict';
import {test} from 'node:test';
import {archiveKoi} from '../src/maps/tong-mon/tang-van-koi.js';
import {koiPose,koiPitch} from '../src/maps/tong-mon/pond-koi.js';
import {courtKoi} from '../src/maps/tong-mon/court-ponds.js';
import {swordKoiPools} from '../src/maps/tong-mon/water-art.js';
import {ritualPonds,ritualPondEdge,pondRimWidth} from '../src/maps/tong-mon/plaza-layout.js';
import {libraryPond,libraryPondWaterline,pointInOutline,swordPondAt} from '../src/maps/tong-mon/island-layout.js';

const pools=[
  {name:'Tàng Vân',x:libraryPond.x,y:libraryPond.y+2,fish:archiveKoi,
    water:(x,y)=>pointInOutline(x,y,libraryPondWaterline)},
  ...ritualPonds.map((p,i)=>({name:'Đá Thử Linh '+i,x:p.x,y:p.y,fish:courtKoi[i],
    water:(x,y)=>ritualPondEdge(x,y,p)>pondRimWidth})),
  ...swordKoiPools.map((p,i)=>({...p,name:'Vấn Kiếm '+i,water:swordPondAt}))
];

test('The original fish stay in their own basins',()=>{
  assert.deepEqual(pools.map(p=>p.fish.length),[2,3,3,2,1,1,1]);
});

for(const {name,x,y,fish,water} of pools) test(name+' — continuous swim, bank and fin clearance',()=>{
  const duration=2*fish[0].route.length;
  const sample=t=>fish.map(koi=>koiPose(koi,t).spine);
  let previous=sample(-1/30);
  for(let frame=0;frame<=duration*30;frame++) {
    const current=sample(frame/30);
    for(const [index,spine] of current.entries()) {
      const {scale}=fish[index];
      for(const [i,p] of spine.entries()) {
        const before=previous[index][i];
        assert.ok(Math.hypot(p.x-before.x,p.y-before.y)<1.5);
        if(i) {
          const q=spine[i-1];
          assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-2*scale)<1e-6);
          assert.ok(p.dx*q.dx+p.dy*q.dy>.92,'abrupt bend');
        }
        // Allow room for open fins as well as the centreline.
        for(const side of [-12*scale,0,12*scale]) {
          const u=x+p.x-p.dy*side,v=y+koiPitch*(p.y+p.dx*side);
          assert.ok(water(u,v),'bank at '+Math.round(u)+','+Math.round(v));
        }
        for(let j=0;j<index;j++) for(const q of current[j]) {
          assert.ok((p.x-q.x)**2+(koiPitch*(p.y-q.y))**2>24**2,'fish overlap');
        }
      }
    }
    previous=current;
  }
  for(const [index,spine] of sample(0).entries()) {
    for(const [i,p] of spine.entries()) {
      const last=previous[index][i];
      assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<1e-6);
    }
  }
});
