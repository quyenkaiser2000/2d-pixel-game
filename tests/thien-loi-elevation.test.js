import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {canWalk,courts,landscape,railOffset,railPosts,sites} from '../src/maps/thien-loi/layout.js';
import {surfaceHeightAt,terrainHeightAt,project,groundPointAt,run,plinth,visiblePlan,stormView} from '../src/maps/thien-loi/elevation.js';
import {station} from '../src/maps/thien-loi/crossings.js';
import {lightningImpact} from '../src/maps/thien-loi/impact.js';
import {arena,isArena} from '../src/maps/thien-loi/arena-plan.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<.0002,a+' != '+b);
test('Thiên Lôi · năm tầng đá, tám sân phẳng và các lối lên không đảo chiều phép chiếu',()=>{
  assert.deepEqual(sites.map(([,x,y])=>terrainHeightAt(x,y)),[0,92,92,92,210,210,210,340,340,340,484]);
  for(const [x,y,w,h] of courts){
    const z=terrainHeightAt(x,y);
    const {rise,run:length}=isArena(x,y)?arena:{rise:plinth,run};
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      for(let d=-10;d<=length;d++){
        const u=x+dx*(w+d),v=y+dy*(h+d);
        near(surfaceHeightAt(u,v),z+rise*(1-Math.max(0,d)/length));
        near(groundPointAt(...project(u,v)).y,v);
        assert.ok(project(u,v+1)[1]>project(u,v)[1]);
      }
    }
  }
  for(const v of [2760,3032,3464,3680])assert.equal(surfaceHeightAt(7384,v),210);
});

test('Thiên Lôi · chặn đủ chân trụ trên cả 16 cầu, giữ thông giữa cầu khi leo dốc',()=>{
  for(const b of landscape().bridges){
    for(const s of [-1,1]){
      const side=s*railOffset(b);
      for(const d of railPosts(b)){
        const [x,y]=bridgeOffset(b.along(d),side);
        assert.ok(!canWalk(x,y));
        assert.deepEqual(station(b,d,side),project(x,y));
        for(const dy of [-4,4])for(const dx of [-4,4])assert.ok(!canWalk(x+dx,y+dy));
      }
      for(let d=b.start;d<=b.end;d+=2){
        assert.ok(!canWalk(...bridgeOffset(b.along(d),side)));
        const [x,y]=bridgeOffset(b.along(d),s*20);
        assert.ok(canWalk(x,y));
        near(groundPointAt(...station(b,d,s*20)).y,y);
      }
    }
  }
});

test('Thiên Lôi · camera theo chân khi dịch chuyển, không bỏ sót hàng gạch qua đỉnh dốc',()=>{
  const eye=stormView();
  for(const [,x,y] of sites)near(eye({x,y},.016,false).y,project(x,y)[1]);
  for(let y=0;y<6400;y+=7){
    const v=y-terrainHeightAt(4200,y);
    const b=visiblePlan({x:3900,y:v-.5,width:600,height:1});
    assert.ok(b.y<=y&&b.y+b.height>=y);
  }
  // One viewport can span both the flat side islands and the rising spine.
  for(const left of [2450,4100])for(let v=650;v<1100;v+=19){
    const b=visiblePlan({x:left,y:v,width:1850,height:85});
    for(let x=left;x<=left+1850;x+=50){
      assert.ok(b.y-terrainHeightAt(x,b.y)<=v);
      const bottom=b.y+b.height;
      assert.ok(bottom-terrainHeightAt(x,bottom)>=v+85);
    }
  }
});

test('Thiên Lôi · sét chạm đúng điểm đánh trên dốc và vùng hình tròn',()=>{
  const x=4200,y=5450,ends=[];
  const ctx={globalAlpha:1,save(){},restore(){},beginPath(){},moveTo(){},lineTo(u,v){this.end=[u,v];},stroke(){ends.push(this.end);}};
  const hunt={dx:0,dy:-1,attack:{x,y,remaining:350,duration:400}};
  lightningImpact(ctx,{shape:'line',reach:145,width:22},hunt,project);
  for(const [index,s] of [[0,-1],[3,1]]){
    const [a,b]=project(x+s*22*.66,y-145);
    near(ends[index][0],a);near(ends[index][1],b);
  }
  ends.length=0;
  lightningImpact(ctx,{shape:'circle',aim:175,reach:70},hunt,project);
  assert.deepEqual(ends[0],project(x,y));
});
