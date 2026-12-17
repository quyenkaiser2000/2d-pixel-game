import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLand,mapHeight,mapWidth,stairAt} from '../src/maps/tong-mon/layout.js';
import {findWalkingRoute} from '../src/engine/walking-route.js';
import {createSectWalkability} from '../src/maps/tong-mon/map.js';
import {astrolabe,moonGroves,moonLights,moonPavilion,moonStairs,moonTerrainMargin,moonWaterAt,moonWillow} from '../src/maps/tong-mon/moon-layout.js';
import {moonWaterline} from '../src/maps/tong-mon/moon-lake.js';
import {createLakeSampler,lakeBounds} from '../src/maps/tong-mon/moon-ripples.js';
import {sacredPlantings} from '../src/maps/tong-mon/forest-layout.js';
import {skywalk} from '../src/maps/tong-mon/plaza-layout.js';

const land=createLand(),walk=createSectWalkability(land);
const [stairs]=moonStairs;

test('Auto-run reaches the far bank behind the willow and exits in both directions',async()=>{
  const world={mapWidth,mapHeight,canWalk:walk},entry={x:2358,y:599},north={x:2365,y:483};
  const door={x:stairs.x,y:stairs.top};
  for(const [start,end] of [[entry,north],[north,entry],[north,door],[door,north]]) {
    const route=await findWalkingRoute(world,start,end);
    assert.deepEqual(route?.at(-1),end);
  }
  const besideRoot=await findWalkingRoute(world,entry,{x:2361,y:503},undefined,{nearest:true});
  assert.ok(besideRoot?.nearest && besideRoot.at(-1).y<moonWillow.y);
});

test('Stone bases stop feet only on the projected face, leaving their cut corners open',()=>{
  assert.ok(!walk(2365,552) && walk(2365,555));
  assert.ok(!walk(2468,786) && walk(2492,784));
  assert.ok(walk(2461,541) && !walk(2461,533));
  assert.ok(!walk(2600,546) && walk(2600,550));
});

function trace(points) {
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],[u,v]=points[i];
    const steps=Math.ceil(Math.hypot(x-u,y-v));
    for(let k=0;k<=steps;k++) {
      const a=x+(u-x)*k/steps,b=y+(v-y)*k/steps;
      for(const [dx,dy] of [[0,0],[4,0],[-4,0],[0,4],[0,-4]]) {
        assert.ok(walk(a+dx,b+dy),`route obstructed at ${a+dx},${b+dy}`);
      }
    }
  }
}

test('Both galleries are reachable from the stair, without stepping through the railing',async()=>{
  const {x,top,bottom}=stairs,y=top+6;
  const world={mapWidth,mapHeight,canWalk:walk},court={x,y:bottom+9};
  assert.ok(!stairAt(x,y) && stairAt(x,bottom-4));
  for(const side of [-1,1]) {
    const wing={x:x+side*151,y};
    trace([[court.x,court.y],[x,y],[wing.x,y]]);
    assert.ok(!walk(wing.x,top+16) && !walk(x+side*170,y));
    for(const [start,end] of [[court,wing],[wing,court]]) {
      assert.deepEqual((await findWalkingRoute(world,start,end))?.at(-1),end);
    }
  }
});

test('All three moon island approaches join the lake circuit and pavilion stair',()=>{
  const junction=[2358,599],east=[2759,624],south=[2440,794],threshold=[stairs.x,555];
  trace([[skywalk.east.x,skywalk.y],junction,[2391,570],[2440,551],[2488,551],threshold,
    [2724,560],[2766,570],east,[2790,627]]);
  trace([threshold,[stairs.x,stairs.top+4]]);
  trace([junction,[2354,657],[2372,712],[2417,764],south,[2432,805]]);
  // Follow the south arc around the solid plinth before turning east.
  trace([south,[2468,796],[2498,792],[2512,779],[2552,778],[2620,785],[2686,760],[2741,721],[2758,656],east]);
  assert.ok(!walk(stairs.x,stairs.top-1));
  assert.ok(!walk(moonPavilion.x-95,stairs.top-24));
  assert.ok(!walk(astrolabe.x,astrolabe.y));
  assert.ok(walk(astrolabe.x,astrolabe.y+18));
});

test('The lunar water, lanterns and roots occupy the same ground as their projections',()=>{
  assert.ok(moonWaterline.length>0);
  for(const [i,[x,y]] of moonWaterline.entries()) {
    const [u,v]=moonWaterline.at(i-1);
    for(let j=0;j<10;j++) {
      const px=x+(u-x)*j/10,py=y+(v-y)*j/10;
      assert.ok(moonWaterAt(px,py));
      assert.ok(!walk(px,py));
    }
  }
  const willow=sacredPlantings.find(t=>t.id==='ngan-nguyet');
  assert.equal(willow.x,moonWillow.x);
  assert.equal(willow.y,moonWillow.y);
  assert.ok(walk(2743,716),'the former willow must no longer collide');
  for(const tree of [...moonGroves,willow]) {
    const {rx,ry,dy=0}=tree.footprint??tree.planter;
    for(let i=0;i<32;i++) {
      const a=i*Math.PI/16,x=tree.x+rx*Math.cos(a),y=tree.y+dy+ry*Math.sin(a);
      assert.ok(moonTerrainMargin(x,y)>0 && !moonWaterAt(x,y),`unsupported root at ${x},${y}`);
    }
    assert.ok(!walk(tree.x,tree.y));
  }
  for(const [x,y] of moonLights) {
    assert.ok(!walk(x,y));
    assert.ok(!moonWaterAt(x,y) && moonTerrainMargin(x,y)>9);
  }
});

test('Moon reflections progress smoothly on the water and a passing wake stays local',()=>{
  const {x,y,w,h,density}=lakeBounds,width=w*density,height=h*density;
  const source=new Uint32Array(width*height);
  for(let i=0;i<source.length;i++) source[i]=0xff686040+(i%width)%91;
  const calm=createLakeSampler(source,[]),drop=createLakeSampler(source,[[2527,663,9,0,30]]);
  const frame=new Uint8ClampedArray(source.length*4),other=frame.slice();
  const at=(u,v)=>4*(Math.floor((v-y)*density)*width+Math.floor((u-x)*density));
  calm(frame,.52);
  for(const [u,v] of moonWaterline) assert.equal(frame[at(u,v)+3],255,'water meets the entire coping');
  drop(other,.52);
  assert.ok(!frame.every((c,i)=>other[i]===c),'a drop should perturb its immediate surroundings');
  assert.equal(other[at(2634,622)],frame[at(2634,622)],'distant eaves remain unaffected');
  drop(other,4);
  calm(frame,4);
  assert.deepEqual(other,frame,'the wake decays completely');
  calm(other,4+1/30);
  assert.ok(frame.some((c,i)=>c!==other[i]),'open water keeps moving between drops');
});
