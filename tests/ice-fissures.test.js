import assert from 'node:assert/strict';
import test from 'node:test';
import {graphics} from '../src/engine/graphics.js';
import {createGroves} from '../src/maps/dong-bang-mach/groves.js';
import {eaves} from '../src/maps/dong-bang-mach/halls-temple.js';
import {createCaveDrips} from '../src/maps/dong-bang-mach/lake-drips.js';
import {createIceFissures,fissureLevel,iceFissures} from '../src/maps/dong-bang-mach/ice-fissures.js';
import {bankField,bridgeInfo,canWalk,gardenStreamAt,iceStageAt,mineRail,projectY,spawn} from '../src/maps/dong-bang-mach/layout.js';

const {pools}=createCaveDrips(createGroves(),eaves);
const seams=iceFissures(pools);

test('Mạch sáng đi theo thềm khô từ cửa động tới Bãi Nghỉ, tránh ray, suối, cầu và hồ boss',()=>{
  const regions=new Set();
  for(const seam of seams){
    regions.add(iceStageAt(seam.x,seam.y));
    for(const {b:{x,y,py}} of seam.segments){
      assert.ok(y>bridgeInfo.ay&&canWalk(x,y)&&bankField(x,y)>25);
      assert.equal(projectY(x,y),py);
      assert.ok(!gardenStreamAt(x,y));
      assert.ok(!mineRail.some(([u,v])=>Math.abs(x-u)<55&&Math.abs(y-v)<38));
      assert.ok(!pools.some(p=>((p.x-x)/p.rx)**2+((p.py-py)/p.ry)**2<1));
    }
  }
  assert.deepEqual(regions,new Set([1,2,3,4,5]));
  assert.ok(seams.some(p=>Math.hypot(p.x-spawn[0],p.y-spawn[1])<200));
});

test('Đường truyền linh khí liên tục, chia nhánh đúng điểm và thu nhỏ về ngọn',()=>{
  for(const {segments} of seams){
    const start=segments[0].a;
    const widths=new Map([[start,Infinity]]);
    for(const {a,b,w} of segments){
      assert.ok(widths.has(a)&&w>0&&w<widths.get(a));
      assert.ok(Math.abs(b.d-a.d-Math.hypot(b.x-a.x,(b.y-a.y)/.64))<1e-8);
      widths.set(b,w);
    }
  }
});

test('Mạch băng lên sáng và dịu dần độc lập FPS, tôn trọng cấu hình và camera',()=>{
  const hero={x:spawn[0],y:spawn[1]},site={...seams[0],level:0};
  const env={hero,dt:.5,reduced:false};
  const saved=graphics.light;
  try{
    graphics.light=true;
    const target=fissureLevel(site,{...env,reduced:true});
    const near=fissureLevel(site,env);
    assert.ok(near>0&&near<target);
    for(let step=0;step<30;step++)site.level=fissureLevel(site,{...env,dt:1/60});
    assert.ok(Math.abs(near-site.level)<1e-8);
    const away=fissureLevel(site,{...env,hero:{x:hero.x+1000,y:hero.y}});
    assert.ok(away>0&&away<near);
    graphics.light=false;
    assert.equal(fissureLevel(site,env),0);
    createIceFissures(pools)({},{...env,bounds:{left:2500,right:3500,top:660,bottom:1640}});
  }finally{graphics.light=saved;}
});
