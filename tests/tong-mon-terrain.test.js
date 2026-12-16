import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {createTerrainPainter,herbTerrain,tileSize} from '../src/maps/tong-mon/terrain.js';

test('Garden terrain covers the visible area and can be reused after a canvas restore',async t=>{
  const png=await readFile(new URL('../assets/maps/tong-mon/duoc-dao-terrain.png',import.meta.url));
  const herbSheet={width:png.readUInt32BE(16),height:png.readUInt32BE(20)};
  const {column,row,cols,rows}=herbTerrain;
  assert.equal(herbSheet.width,cols*tileSize);
  assert.equal(herbSheet.height,rows*tileSize);
  const copies=[];
  const composite={clearRect(){},drawImage(...args){copies.push(args);}};
  const original=globalThis.document;
  t.after(()=>{
    if(original===undefined) delete globalThis.document;
    else globalThis.document=original;
  });
  globalThis.document={createElement:()=>({dataset:{},getContext:()=>composite})};
  let restore;
  const canvas={addEventListener(type,fn){if(type==='contextrestored') restore=fn;}};
  const ctx={canvas,save(){},restore(){},drawImage(){}};
  // No procedural renderer should have to read land data in this view.
  const painter=createTerrainPainter({},undefined,{herbSheet});
  const paint=()=>painter.drawGround(ctx,306,1422,780,440);
  paint();
  const tiles=cols*rows;
  assert.equal(copies.length,tiles);
  for(let i=0;i<tiles;i++) {
    const [image,sx,sy,sw,sh,dx,dy,dw,dh]=copies[i];
    assert.equal(image,herbSheet);
    assert.deepEqual([sw,sh,dw,dh],Array(4).fill(tileSize));
    assert.deepEqual([sx,sy],[i%cols*tileSize,Math.floor(i/cols)*tileSize]);
    assert.deepEqual([dx,dy],[sx+column*tileSize,sy+(row-4)*tileSize]);
  }
  paint();
  assert.equal(copies.length,tiles);
  restore({target:canvas});
  paint();
  assert.deepEqual(copies.slice(tiles),copies.slice(0,tiles));
  painter.dispose();
});
