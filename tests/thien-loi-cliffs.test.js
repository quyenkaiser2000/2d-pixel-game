import test from 'node:test';
import assert from 'node:assert/strict';
import {landscape,cell,mapHeight,LAND} from '../src/maps/thien-loi/layout.js';
import {terrainHeightAt,rockBounds} from '../src/maps/thien-loi/elevation.js';
import {cliffColumns} from '../src/maps/thien-loi/cliff-profile.js';
import {cliffFaces} from '../src/maps/thien-loi/crags.js';

test('Thiên Lôi · vách khớp mép đất, dừng đúng bờ đối diện, chừa cầu và cửa thác',()=>{
  const {bank,at}=landscape();
  function land(x,y){
    const u=x-x%cell,v=y-y%cell,i=x-u,j=y-v;
    const row=b=>bank(u,b)*(cell-i)+bank(u+cell,b)*i;
    return row(v)*(cell-j)+row(v+cell)*j>=0;
  }
  const columns=cliffColumns();
  for(const [x,spans] of columns.entries()){
    for(const {lip,base,clear,width,lift,reach} of spans){
      assert.ok(land(x,lip-1)&&!land(x,lip));
      assert.ok(lip<base&&base<=mapHeight);
      if(base<mapHeight)assert.ok(!land(x,base-1)&&land(x,base));
      assert.ok(Number.isFinite(width)&&width>=0&&reach>0&&lip+reach<mapHeight);
      assert.equal(lift,terrainHeightAt(x,lip));
      if(clear)assert.equal(at(x,lip-8),LAND);
    }
  }
  assert.ok(columns[4200].length>=5);
  for(let x=7348;x<=7428;x++)
    assert.equal(columns[x].find(s=>s.lip>3600&&s.lip<3760)?.clear,false);
});

test('Thiên Lôi · gờ đá, rễ và sương khớp từng pixel khi ghép các ô địa hình',()=>{
  const tile=(x,y,size)=>{
    const data=new Uint8ClampedArray(size*size*4);
    cliffFaces(data,x,y,size);
    return new Uint32Array(data.buffer);
  };
  const left=3520,top=960,size=320;
  const full=tile(left,top,2*size);
  assert.ok(full.some(px=>px!==0));
  for(const dx of [0,size])for(const dy of [0,size]){
    const part=tile(left+dx,top+dy,size);
    for(let v=0;v<size;v++){
      const from=(v+dy)*2*size+dx;
      assert.deepEqual(part.subarray(v*size,(v+1)*size),full.subarray(from,from+size));
    }
  }
  // At the summit, a second alpha blend in the same row leaves a dark stripe.
  for(const y of [1280,2240,3840,5440])
    assert.equal(rockBounds(3840,y-size,size,size).low,rockBounds(3840,y,size,size).high);
});
