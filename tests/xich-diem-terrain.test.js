import {test} from 'node:test';
import assert from 'node:assert/strict';
import {field} from '../src/maps/tong-mon/terrain-field.js';
import {cell,landscape,DECK,LAVA,RIDGE,ROAD} from '../src/maps/xich-diem/layout.js';
import {span,tileField,tileRelief} from '../src/maps/xich-diem/terrain.js';

test('Xích Diễm · ba lớp vân nền khớp mẫu thế giới ở từng điểm tới sát cạnh ô',()=>{
  for(const [x,y] of [[0,0],[5760,2880],[6080,2880],[5760,3200],[7680,5760]]){
    for(const [dx,dy,seed] of [[104,77,772],[29,18,615],[8,5,873]]){
      const value=tileField(x,y,dx,dy,seed);
      for(let j=0;j<span;j+=2)for(let i=0;i<span;i+=2)
        assert.equal(value(i,j),field((x+i)/dx,(y+j)/dy,seed));
    }
  }
});

test('Xích Diễm · mẫu đệm dùng chung giữ đúng ánh hắt, đường mòn và mép cầu',()=>{
  const {at}=landscape(),n=span/cell+1;
  for(const [left,top] of [[0,0],[5440,3200],[5760,3200],[6080,3200],[7680,5760]]){
    let reads=0;
    const tile=tileRelief(left,top,(x,y)=>{reads++;return at(x,y);});
    assert.ok(reads<2*n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=left+i*cell,y=top+j*cell,k=j*n+i;
      let light=0,wear=0;
      for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){
        const weight=11-u*u-v*v;
        if(weight<=0)continue;
        const kind=at(x+u*24,y+v*16);
        if(kind===LAVA)light+=weight*.032;
        if(kind===RIDGE)light-=weight*.023;
        if(kind===ROAD||kind===DECK)wear+=weight;
      }
      assert.equal(tile.light[k],Math.fround(light));
      assert.equal(tile.traffic[k],Math.fround(wear/191));
      assert.equal(tile.molten[k],Number([LAVA,DECK].includes(at(x,y))));
      assert.equal(tile.rock[k],Number(at(x,y)===RIDGE));
    }
  }
});
