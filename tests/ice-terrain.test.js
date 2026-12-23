import assert from 'node:assert/strict';
import test from 'node:test';
import {bankField,bridgeInfo,canWalk,mapHeight,mapWidth,projectY,unprojectY} from '../src/maps/dong-bang-mach/layout.js';
import {iceCliffs} from '../src/maps/dong-bang-mach/ice-crags.js';
import {paving} from '../src/maps/dong-bang-mach/ice-paving.js';
import {paintShelf} from '../src/maps/dong-bang-mach/ground-shelf.js';

test('Mép vách theo đúng bờ đi lại và dừng trước thềm đất kế tiếp',()=>{
  const profiles=iceCliffs();
  assert.equal(profiles.length,mapWidth/2);
  let intervals=0;
  for(const [j,walls] of profiles.entries()){
    const x=j*2;
    let last=-Infinity;
    for(const wall of walls){
      assert.ok(wall.lip>=last&&wall.lip<wall.base);
      assert.equal(wall.lip,projectY(x,wall.ground));
      assert.ok(Math.abs(bankField(x,wall.ground))<1e-6);
      assert.ok(Number.isFinite(wall.width)&&wall.reach>0);
      assert.ok(bankField(x,unprojectY(x,(wall.lip+wall.base)/2))<0);
      if(wall.base!==mapHeight)intervals++;
      last=wall.base;
    }
  }
  assert.ok(intervals>0);
});

test('Đá lát không gập mặt tại khúc cua và mở vừa khít chân Huyền Băng Kiều',()=>{
  const {ax,ay,bx,by,halfWidth}=bridgeInfo;
  const span=Math.hypot(bx-ax,by-ay);
  for(const [s,[x,y]] of [[-1,paving.at(-1).left],[1,paving.at(-1).right]]){
    assert.ok(Math.abs(x-ax+(by-ay)*halfWidth*s/span)<1e-6);
    assert.ok(Math.abs(y-projectY(x,ay+(bx-ax)*halfWidth*s/span))<1e-6);
  }
  for(let i=1;i<paving.length;i++){
    const a=paving[i-1],b=paving[i];
    assert.ok(canWalk(b.x,b.planY),'Tâm đường bị chặn ở hàng '+i);
    const points=[a.left,b.left,b.right,a.right];
    for(let j=0;j<4;j++){
      const [x,y]=points[j],[u,v]=points[(j+1)%4],[p,q]=points[(j+2)%4];
      assert.ok((u-x)*(q-v)-(v-y)*(p-u)>0,'Viên đá bị lật ở hàng '+i);
    }
  }
});

// Capture only the raster layer. Vector gravel and road strokes are
// composited by the browser after this buffer has been put on the tile.
function raster(x,y,size){
  let pixels;
  const g=new Proxy({
    createImageData:()=>({data:new Uint8ClampedArray(size*size*4)}),
    putImageData:img=>{pixels=img.data;}
  },{get:(target,key)=>target[key]??(()=>{})});
  paintShelf(g,x,y,size);
  return pixels;
}
test('Nền tuyết, vách, gờ băng và sương vực không có đường nối giữa các ô',()=>{
  for(const [x,y] of [[1280,4416],[1260,8230],[2880,-320]]){
    const all=raster(x,y,320);
    for(const x0 of [0,160])for(const y0 of [0,160]){
      const part=raster(x+x0,y+y0,160);
      for(let j=0;j<160;j++){
        const src=((y0+j)*320+x0)*4;
        const start=j*160*4;
        assert.deepEqual(part.subarray(start,start+640),all.subarray(src,src+640),
          'Lệch màu tại '+(x+x0)+','+(y+y0+j));
      }
    }
  }
});
