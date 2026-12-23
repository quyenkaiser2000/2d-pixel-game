import assert from 'node:assert/strict';
import test from 'node:test';
import {crystalCluster} from '../src/maps/dong-bang-mach/frost-prisms.js';
import {createGroves} from '../src/maps/dong-bang-mach/groves.js';
import {frostBed} from '../src/maps/dong-bang-mach/frost-bed.js';
import {projectY,scenery} from '../src/maps/dong-bang-mach/layout.js';

test('Mỗi cụm băng có trục khúc xạ nằm trong mặt cắt và đầu nhọn phía trên chân',()=>{
  for(const region of ['frost','garden','mine','cavern','lake']){
    const forms=new Set();
    for(let i=0;i<8;i++){
      const {focus}=crystalCluster(i,region);
      const {foot,crown,tip}=focus;
      assert.deepEqual(focus,crystalCluster(i,region).focus);
      for(let j=0;j<foot.length;j++){
        assert.ok(tip[1]<crown[j][1]&&crown[j][1]<foot[j][1]);
        if(j>0){
          assert.ok(foot[j][0]>foot[j-1][0]);
          assert.ok(crown[j][0]>crown[j-1][0]);
        }
      }
      forms.add(tip.join(','));
    }
    assert.equal(forms.size,8);
  }
});

test('Đá và pha lê giữ nguyên điểm va chạm và ánh hắt đúng loại khoáng khi lên dốc',()=>{
  const props=scenery();
  const before=props.map(({x,y,rx,ry})=>[x,y,rx,ry]);
  const render=createGroves();
  assert.deepEqual(props.map(({x,y,rx,ry})=>[x,y,rx,ry]),before);
  const seen=new Set();
  for(const [i,{x,y,sprite}] of props.entries()){
    if(!['boulder','crystals','ore'].includes(sprite))continue;
    seen.add(sprite);
    const obj=render[i];
    assert.deepEqual([obj.x,obj.y],[x,y]);
    assert.ok(obj.w>0&&obj.h>0);
    if(sprite==='boulder')continue;
    const left=2*Math.round(x/2)-8,top=2*Math.round(projectY(x,y)/2)-8;
    const {crystal,stride}=frostBed(left,top,16);
    const reflected=crystal[5*stride+5];
    assert.equal(Math.sign(reflected),sprite==='ore'?-1:1);
  }
  assert.equal(seen.size,3);
});
