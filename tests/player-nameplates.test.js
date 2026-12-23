import {socialScene} from '../src/ui/social-scene.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {drawNameplate,nameplateBounds} from '../src/characters/nameplate.js';

const ctx={
  canvas:{width:640,height:400},
  getTransform:()=>({a:1,d:1,e:0,f:0}),
  save(){},restore(){},translate(){},strokeText(){},fillRect(){},
  measureText:text=>({width:text.length*4})
};

test('Đứng trùng vị trí vẫn vẽ đủ tên và cảnh giới của hai người',()=>{
  const lines=[];
  const g={...ctx,fillText:text=>lines.push(text)};
  for (const name of ['Thanh Vân','Minh Phong']) {
    drawNameplate(g,{name,realm:'Trúc Cơ tầng 1'},320,200,{local:name==='Thanh Vân'});
  }
  assert.deepEqual(lines,['Thanh Vân','Trúc Cơ tầng 1','Minh Phong','Trúc Cơ tầng 1']);
});

test('Danh hiệu và vùng chọn không dịch khi đi tới, đứng sát, đi xuyên qua rồi rời xa',()=>{
  const hero={name:'Linh Chi',skin:'thanh-lien',achievement:{name:'Song Long Chí Tôn'}};
  const neighbor={name:'Thanh Vân',towerTitle:'de-nhat',frame:{id:'khung-tuyet-nha'}};
  const fixed=nameplateBounds(ctx,hero,320,260);
  assert.equal(fixed.bottom,260-96+10);
  for (const dx of [200,125,121,80,45,1,0,-1,-45,-80,-125,-200]) {
    socialScene.begin(ctx,320+dx,260);
    const other=nameplateBounds(ctx,neighbor,320+dx,260,true);
    assert.equal(other.bottom,260-64+10);
    const bounds=nameplateBounds(ctx,hero,320,260);
    assert.deepEqual(bounds,fixed);
    socialScene.label(ctx,bounds,'lotus');
    assert.equal(socialScene.hit({x:320,y:260-96-9}),'lotus');
    assert.equal(socialScene.hit({x:320,y:260-57}),undefined);
  }
  socialScene.clear();
});

test('Bảng tên theo đúng tâm và độ cao của ngoại hình trong lúc di chuyển',()=>{
  for (const [skin,lift] of [['default',59],['truc-anh',66],['thanh-lien',96]]) {
    for (const [x,y] of [[200,280],[310,260],[320,260],[330,260],[440,280]]) {
      const hero={name:'Linh Chi',skin};
      let anchor;
      drawNameplate({...ctx,translate:(cx,cy)=>{anchor=[cx,cy];},fillText(){}},hero,x,y,{});
      assert.deepEqual(anchor,[x,y-lift]);
      const bounds=nameplateBounds(ctx,hero,x,y);
      assert.deepEqual([bounds.x,bounds.bottom-10],anchor);
    }
  }
});

test('Trúc Ảnh nâng thanh máu khi đi bộ và giữ độ cao cũ khi cưỡi thú',()=>{
  const hero={name:'Linh Chi',skin:'truc-anh'};
  for (const [mounted,lift] of [[undefined,71],['tiger',60]]) {
    const player={...hero,mounted};
    const bounds=nameplateBounds(ctx,player,320,260,true);
    assert.equal(bounds.bottom,260-lift+10);
    let anchor;
    drawNameplate({...ctx,translate:(x,y)=>{anchor=y;},fillText(){}},player,320,260,{local:true});
    assert.equal(anchor,bounds.bottom-10);
  }
});

test('Truyền Nhân Kiếm Vực dùng khung riêng dù cùng phẩm Huyền thoại',t=>{
  const images=[];
  const previous=globalThis.Image;
  t.after(()=>{if(previous)globalThis.Image=previous;else delete globalThis.Image;});
  globalThis.Image=class {complete=true;naturalWidth=512;};
  const g={...ctx,fillText(){},drawImage:image=>images.push(new URL(image.src).pathname.split('/').pop()),
    measureText:()=>({width:70,actualBoundingBoxLeft:35,actualBoundingBoxRight:35})};
  for(const id of ['truyen-nhan-kiem-vuc','other','truyen-nhan-kiem-vuc']){
    drawNameplate(g,{name:'Thanh Vân',achievement:{id,name:'Danh hiệu',rarity:'mythic'}},320,200,{reducedEffects:true});
  }
  assert.deepEqual(images,['kiem-vuc.webp','mythic.webp','kiem-vuc.webp']);
});
