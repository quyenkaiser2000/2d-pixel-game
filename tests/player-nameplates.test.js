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
  assert.equal(placed[0].x,placed[1].x);
  assert.equal(placed[1].bottom,placed[0].top);
});

test('Bảng tên không chạy ngang hay bị đẩy quá một hàng khi đứng giữa đám đông',()=>{
  const placed=[];
  const hero={name:'Kiếm Tâm',towerTitle:'de-nhat',frame:{id:'khung-tuyet-nha'}};
  for (let i=0;i<9;i++) {
    const [x,y]=placeNameplate(ctx,placed,hero,320,260,i===0);
    assert.equal(x,320);
    assert.ok(y<=260 && y>=260-76);
  }
  assert.equal(placed.length,9);
  assert.deepEqual(placeNameplate(ctx,placed,hero,80,390),[80,390]);
});

test('Thanh Liên cạnh nhân vật có danh hiệu chỉ nhích lên phần giao nhau',()=>{
  const hero={name:'Linh Chi',skin:'thanh-lien',achievement:{name:'Song Long Chí Tôn'}};
  const placed=[];
  placeNameplate(ctx,placed,{...hero,skin:'default',frame:{}},200,300,true);
  for (const dx of [121,80,45,0,-45]) {
    const [x,y]=placeNameplate(ctx,[...placed],hero,200+dx,260);
    assert.equal(x,200+dx);
    assert.equal(y,254);
  }
  assert.deepEqual(placeNameplate(ctx,placed,hero,200,200),[200,200]);
});

test('Thanh Liên giữ độ cao bảng tên và vùng chọn sau khi xếp cạnh người khác',()=>{
  const placed=[];
  const hero={name:'Linh Chi',realm:'Trúc Cơ tầng 1',skin:'thanh-lien'};
  placeNameplate(ctx,placed,hero,320,200,true);
  assert.equal(placed[0].bottom,200-84+10);
  const [x,y]=placeNameplate(ctx,placed,hero,320,200);
  assert.equal(x,320);
  let anchor;
  drawNameplate({...ctx,translate:(cx,cy)=>{anchor=cy;},fillText(){}},hero,x,y,{});
  assert.equal(anchor,y-79);
  socialScene.begin(ctx,320,200);
  socialScene.label(ctx,placed.at(-1),'lotus');
  assert.equal(socialScene.hit({x,y:anchor-9}),'lotus');
  assert.equal(socialScene.hit({x,y:y-57}),undefined);
  socialScene.clear();
});
