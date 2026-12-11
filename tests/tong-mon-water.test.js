import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {inflateSync} from 'node:zlib';
import {swordPlaza} from '../src/maps/tong-mon/island-layout.js';
import {createLand} from '../src/maps/tong-mon/layout.js';
import {fitSwordCascade} from '../src/maps/tong-mon/water-art.js';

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

test('Tông Môn water atlases animate through all 60 frames',async()=>{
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
