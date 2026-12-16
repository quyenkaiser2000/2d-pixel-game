import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {inflateSync} from 'node:zlib';
import {herbFountain,herbPond,pointInOutline,swordPlaza} from '../src/maps/tong-mon/island-layout.js';
import {herbPondLayer,herbWaterline,inletPoint} from '../src/maps/tong-mon/herb-pond-art.js';
import {fountainJets} from '../src/maps/tong-mon/jade-spring.js';
import {createLand} from '../src/maps/tong-mon/layout.js';
import {drawCliffWater,dropFraction} from '../src/maps/tong-mon/cliff-waterfall.js';
import {herbBrook,herbBrookCrossing,springSection} from '../src/maps/tong-mon/valley-layout.js';
import {fitSwordCascade} from '../src/maps/tong-mon/water-art.js';
import {herbCascades} from '../src/maps/tong-mon/herb-island-effects.js';

test('Dược Đảo water is recessed behind the front coping and inside the back wall',()=>{
  const {x,y,rx,ry}=herbPond;
  assert.deepEqual([herbFountain.x,herbFountain.y],[x,y]);
  assert.ok(pointInOutline(x,y,herbWaterline));
  for(const [u,v] of herbWaterline) assert.ok(((u-x)/rx)**2+((v-y)/ry)**2<1);
  const ys=herbWaterline.map(([,v])=>v-y);
  assert.ok(-Math.min(...ys)>Math.max(...ys));
  assert.ok(!pointInOutline(x,y+ry-8,herbWaterline));
});

test('Dược Đảo inlet clears the bridge arch and follows a continuous curve into the pond',()=>{
  const {x,y}=herbPond;
  const lip=herbBrookCrossing.y+herbBrookCrossing.h+6;
  let [u,v]=inletPoint(0);
  assert.equal(y+v,lip);
  assert.ok(herbPondLayer.bounds.y<=lip-8);
  const [a,b]=herbBrook.at(-3),[c,d]=herbBrook.at(-2);
  assert.ok(Math.abs(x+u-(a+(c-a)*(lip-b)/(d-b)))<1e-6);
  for(let i=1;i<=60;i++) {
    const t=i/60,[nx,ny]=inletPoint(t);
    assert.ok(nx<u && ny>v && Math.hypot(nx-u,ny-v)<1);
    assert.ok(inletPoint(t,-4)[0]<nx && inletPoint(t,4)[0]>nx);
    u=nx;v=ny;
  }
  assert.ok(pointInOutline(x+u,y+v,herbWaterline));
});

test('Lotus jets stay seated, crest and fall onto the correct level as pressure varies',()=>{
  const {x,y,w,h,overhang}=herbFountain;
  const main=fountainJets.filter(j=>j.layer!=='crown');
  assert.equal(main.length,4);
  for(const j of fountainJets) {
    const start=j.at(0,0);
    if(j.layer==='crown') {
      assert.ok((j.endX/22.5)**2+((j.endY+34)/9.4)**2<1);
    } else {
      for(const dx of [-7,7]) for(const dy of [-3,3])
        assert.ok(pointInOutline(x+j.endX+dx,y+j.endY+dy,herbWaterline));
    }
    for(let frame=0;frame<100;frame++) {
      const t=frame/25;
      assert.deepEqual(j.at(0,t),start);
      assert.deepEqual(j.at(1,t),[j.endX,j.endY]);
      assert.ok(j.at(.125,t)[1]<start[1] && j.at(.875,t)[1]<j.endY);
      for(let i=0;i<=24;i++) {
        const [u,v]=j.at(i/24,t);
        assert.ok(Math.abs(u)+j.width<w/2 && v>-h && v<overhang);
      }
    }
  }
});

test('Dược Đảo cascades begin on the mapped cliff lip beyond the walking routes',()=>{
  const land=createLand();
  const falls=herbCascades(land);
  assert.equal(falls.length,3);
  for(const {x,y,length,edge} of falls) {
    assert.ok(!land.onRoad(x,y) && !land.nearBridge(x,y));
    assert.ok(land.marginAt(x,y-4)>0 && land.marginAt(x,y+length)<0);
    for(const [u,v] of edge) assert.ok(land.marginAt(u,v-2)>0 && land.marginAt(u,v+2)<0);
  }
});

test('Each Vấn Kiếm waterfall fades before the lower bank',()=>{
  const land=createLand();
  const cascades=swordPlaza.spouts.map(spout=>fitSwordCascade(land,spout));
  for(const {x,y,w,length} of cascades) {
    const lips=[x-w/2,x,x+w/2];
    assert.ok(length>70 && length<200);
    assert.ok(lips.every(px=>land.marginAt(px,y+length-4)<1));
    assert.ok(lips.some(px=>land.marginAt(px,y+length+4)>=1));
  }
  assert.ok(cascades[0].length<cascades[1].length);
});

test('The channel, foam and accelerating curtain share one lip and fade in open air',()=>{
  const land=createLand(),springs=herbCascades(land);
  const falls=[...springs,...swordPlaza.spouts.map(sp=>fitSwordCascade(land,sp))];
  assert.equal(springs.filter(f=>f.branches.length===2).length,1);
  for(const {x,width,y,length,branches,sword} of falls) {
    for(const {bank,crest,end} of branches) {
      assert.equal(bank.length,crest.length);
      assert.ok(end<=y+length);
      for(const [i,[u,v]] of bank.entries()) {
        if(!sword) assert.deepEqual(springSection(x,width,u,v,0),[u,v]);
        const [px,py]=crest[i];
        assert.equal(px,u);
        assert.ok(py>v && end>py);
        let prev=py,speed=0;
        for(let frame=1;frame<=60;frame++) {
          const h=py+(end-py)*dropFraction(frame/60);
          assert.ok(h-prev>speed);
          speed=h-prev;
          prev=h;
        }
        assert.equal(prev,end);
      }
    }
  }
});

test('A cropped waterfall keeps the original edges through the first offscreen sample',()=>{
  const edge=(x,y)=>({x,y,h:200-y,vx:1,ax:2,flight:1,seed:3});
  const fall={x:10,y:40,length:160,imageStamp:{},strips:[{a:edge(9,40),b:edge(12,46)}]};
  function samples(bottom) {
    const points=[];
    const add=(x,y)=>points.push([x,y]);
    const g={drawImage(){},beginPath(){},moveTo:add,lineTo:add,fill(){}};
    drawCliffWater(g,fall,0,true,bottom===undefined?undefined:{y:0,height:bottom});
    return points;
  }
  const all=samples();
  assert.deepEqual(samples(30),[]);
  for(const bottom of [42,58,100,154]) {
    const part=samples(bottom),mid=part.length/2;
    assert.ok(part.length>0 && part.length<all.length);
    assert.ok(part[mid-1][1]>bottom && part[mid][1]>bottom);
    assert.deepEqual(part,[...all.slice(0,mid),...all.slice(-mid)]);
  }
  assert.deepEqual(samples(220),all);
});

test('Legacy Tông Môn water atlases retain all 60 frames',async()=>{
  const sheets=[['van-kiem-waterfall',64,158],['van-kiem-spout',50,44],['linh-duoc-fountain',120,104]];
  for(const [file,width,height] of sheets) {
    const png=await readFile(new URL(`../assets/maps/tong-mon/${file}.png`,import.meta.url));
    const sheetWidth=png.readUInt32BE(16),sheetHeight=png.readUInt32BE(20);
    const columns=8,rowBytes=sheetWidth*4+1;
    assert.equal(sheetWidth,columns*width);
    assert.equal(sheetHeight,8*height);
    const chunks=[];
    for(let offset=8;offset<png.length;) {
      const length=png.readUInt32BE(offset);
      if(png.toString('ascii',offset+4,offset+8)==='IDAT') chunks.push(png.subarray(offset+8,offset+8+length));
      offset+=length+12;
    }
    const pixels=inflateSync(Buffer.concat(chunks));
    for(let start=0;start<pixels.length;start+=rowBytes) {
      const filter=pixels[start];
      assert.ok(filter===0 || filter===1,`${file}: expected unfiltered or Sub-filtered RGBA rows`);
      if(filter===1) for(let i=start+5;i<start+rowBytes;i++) pixels[i]+=pixels[i-4];
      for(let alpha=start+4;alpha<start+rowBytes;alpha+=4) {
        if(pixels[alpha]===0) pixels.fill(0,alpha-3,alpha);
      }
    }
    const frame=index=>{
      const x=index%columns*width,y=Math.floor(index/columns)*height;
      return Buffer.concat(Array.from({length:height},(_,row)=>{
        const start=(y+row)*rowBytes+1+x*4;
        return pixels.subarray(start,start+width*4);
      }));
    };
    const first=frame(0);
    let previous=first;
    for(let index=1;index<60;index++) {
      const current=frame(index);
      assert.ok(!previous.equals(current),`${file} holds on frame ${index}`);
      previous=current;
    }
    assert.ok(!previous.equals(first),`${file} holds at the loop point`);
  }
});
