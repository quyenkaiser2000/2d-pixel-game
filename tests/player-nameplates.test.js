import {socialScene} from '../src/ui/social-scene.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {drawNameplate,placeNameplate} from '../src/characters/nameplate.js';

const ctx={
  canvas:{width:640,height:400},
  getTransform:()=>({a:1,d:1,e:0,f:0}),
  save(){},restore(){},translate(){},strokeText(){},fillRect(){},
  measureText:text=>({width:text.length*4})
};

test('Đứng sát nhau vẫn hiện tên và cảnh giới của cả hai người',()=>{
  const placed=[],lines=[];
  const g={...ctx,fillText:text=>lines.push(text)};
  for (const name of ['Thanh Vân','Minh Phong']) {
    const hero={name,realm:'Trúc Cơ tầng 1'};
    const local=!placed.length;
    const [x,y]=placeNameplate(g,placed,hero,320,200,local);
    if (local) assert.deepEqual([x,y],[320,200]);
    drawNameplate(g,hero,x,y,{local});
  }
  assert.deepEqual(lines,['Thanh Vân','Trúc Cơ tầng 1','Minh Phong','Trúc Cơ tầng 1']);
  assert.notEqual(placed[0].x,placed[1].x);
});

test('Xếp đủ khung và danh hiệu khi hơn sáu người đứng cùng vị trí',()=>{
  const placed=[];
  const hero={name:'Kiếm Tâm',towerTitle:'de-nhat',frame:{id:'khung-tuyet-nha'}};
  for (let i=0;i<9;i++) placeNameplate(ctx,placed,hero,320,260,i===0);
  assert.equal(placed.length,9);
  for (const [i,a] of placed.entries()) {
    assert.ok(a.top>=0 && a.bottom<=400 && a.x>=a.half && a.x+a.half<=640);
    for (const b of placed.slice(0,i)) {
      assert.ok(a.bottom<=b.top || b.bottom<=a.top || Math.abs(a.x-b.x)>=a.half+b.half);
    }
  }
  assert.deepEqual(placeNameplate(ctx,placed,hero,80,390),[80,390]);
});

test('Thanh Liên giữ độ cao bảng tên và vùng chọn sau khi xếp cạnh người khác',()=>{
  const placed=[];
  const hero={name:'Linh Chi',realm:'Trúc Cơ tầng 1',skin:'thanh-lien'};
  placeNameplate(ctx,placed,hero,320,200,true);
  assert.equal(placed[0].bottom,200-84+10);
  const [x,y]=placeNameplate(ctx,placed,hero,320,200);
  assert.notEqual(x,320);
  let anchor;
  drawNameplate({...ctx,translate:(cx,cy)=>{anchor=cy;},fillText(){}},hero,x,y,{});
  assert.equal(anchor,y-79);
  socialScene.begin(ctx,320,200);
  socialScene.label(ctx,placed.at(-1),'lotus');
  assert.equal(socialScene.hit({x,y:anchor-9}),'lotus');
  assert.equal(socialScene.hit({x,y:y-57}),undefined);
  socialScene.clear();
});
